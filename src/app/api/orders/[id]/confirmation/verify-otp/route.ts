import crypto from "crypto";
import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { formatPhoneNumber } from "@/features/admin/sms/utils/phoneNumberUtils";
import { getOrderConfirmationSettings } from "@/features/admin/order-confirmation/schema/orderConfirmationSettings.schema";
import { OrderConfirmationOtpModel } from "@/features/admin/order-confirmation/schema/orderConfirmationOtp.schema";
import {
  authorizeOrderCustomer,
  hashOtp,
  ORDER_ACCESS_COOKIE,
} from "@/features/admin/order-confirmation/lib/orderConfirmation";

const bodySchema = z.object({ otp: z.string().regex(/^\d{6}$/) });

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success)
    return NextResponse.json(
      {
        success: false,
        code: "INVALID_OTP",
        message: "Enter a valid six-digit code",
      },
      { status: 400 },
    );
  await connectToDatabase();
  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json(
      { success: false, message: "Order is unavailable" },
      { status: 404 },
    );
  }
  const settings = await getOrderConfirmationSettings();
  if (!settings.enabled)
    return NextResponse.json(
      {
        success: false,
        code: "FEATURE_DISABLED",
        message: "Order confirmation is unavailable",
      },
      { status: 403 },
    );
  const order = await OrderModel.findById(id)
    .select("customer order_status invoice_id grand_total")
    .lean();
  if (
    !order ||
    !(await authorizeOrderCustomer(
      order,
      request.cookies.get(ORDER_ACCESS_COOKIE)?.value,
    ))
  )
    return NextResponse.json(
      { success: false, message: "Order is unavailable" },
      { status: 404 },
    );
  if (order.order_status === "confirmed")
    return NextResponse.json({
      success: true,
      code: "ALREADY_CONFIRMED",
      data: { order_status: "confirmed" },
    });
  if (order.order_status !== "pending")
    return NextResponse.json(
      {
        success: false,
        code: "NOT_ELIGIBLE",
        message: "Order can no longer be confirmed",
      },
      { status: 409 },
    );

  const challenge = await OrderConfirmationOtpModel.findOne({
    order_id: order._id,
    consumed_at: null,
    invalidated_at: null,
  })
    .sort({ createdAt: -1 })
    .select("+otp_hash");
  if (!challenge || challenge.expires_at <= new Date())
    return NextResponse.json(
      {
        success: false,
        code: "OTP_EXPIRED",
        message: "The verification code has expired",
      },
      { status: 410 },
    );
  if (challenge.attempts >= challenge.max_attempts)
    return NextResponse.json(
      {
        success: false,
        code: "TOO_MANY_ATTEMPTS",
        message: "Too many incorrect attempts. Request a new code.",
      },
      { status: 429 },
    );
  const supplied = Buffer.from(hashOtp(id, parsed.data.otp), "hex");
  const expected = Buffer.from(challenge.otp_hash, "hex");
  if (
    supplied.length !== expected.length ||
    !crypto.timingSafeEqual(supplied, expected)
  ) {
    await OrderConfirmationOtpModel.updateOne(
      { _id: challenge._id, attempts: { $lt: challenge.max_attempts } },
      { $inc: { attempts: 1 } },
    );
    return NextResponse.json(
      {
        success: false,
        code: "INVALID_OTP",
        message: "The verification code is incorrect",
      },
      { status: 400 },
    );
  }
  const confirmedAt = new Date();
  const updated = await OrderModel.findOneAndUpdate(
    { _id: order._id, customer: order.customer, order_status: "pending" },
    {
      $set: {
        order_status: "confirmed",
        order_status_added_at: confirmedAt,
        customer_confirmed_at: confirmedAt,
        confirmed_at: confirmedAt,
        confirmation_method: "customer_otp",
      },
    },
    { new: true, runValidators: true },
  ).lean();
  if (!updated) {
    const current = await OrderModel.findById(order._id)
      .select("order_status")
      .lean();
    return current?.order_status === "confirmed"
      ? NextResponse.json({
          success: true,
          code: "ALREADY_CONFIRMED",
          data: { order_status: "confirmed" },
        })
      : NextResponse.json(
          {
            success: false,
            code: "NOT_ELIGIBLE",
            message: "Order can no longer be confirmed",
          },
          { status: 409 },
        );
  }
  await OrderConfirmationOtpModel.updateOne(
    { _id: challenge._id, consumed_at: null },
    { $set: { consumed_at: confirmedAt } },
  );
  const customer = (await CustomerModel.findById(order.customer)
    .select("name phone")
    .lean()) as { name?: string; phone?: string } | null;
  if (customer?.phone)
    void sendSMS({
      templateKey: "order_confirmed",
      phoneNumber: formatPhoneNumber(customer.phone),
      variables: {
        customer_name: customer.name || "",
        invoice_id: order.invoice_id || id,
        invoice_due: String(order.grand_total || 0),
      },
    });
  return NextResponse.json({
    success: true,
    data: {
      order_status: updated.order_status,
      customer_confirmed_at: confirmedAt,
    },
  });
}
