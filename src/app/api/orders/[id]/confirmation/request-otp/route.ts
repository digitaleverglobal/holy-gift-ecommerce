import crypto from "crypto";
import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { formatPhoneNumber } from "@/features/admin/sms/utils/phoneNumberUtils";
import { getOrderConfirmationSettings } from "@/features/admin/order-confirmation/schema/orderConfirmationSettings.schema";
import { OrderConfirmationOtpModel } from "@/features/admin/order-confirmation/schema/orderConfirmationOtp.schema";
import {
  authorizeOrderCustomer,
  generateOtp,
  hashOtp,
  maskPhone,
  ORDER_ACCESS_COOKIE,
} from "@/features/admin/order-confirmation/lib/orderConfirmation";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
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
    .select("customer order_status invoice_id")
    .lean();
  if (
    !order ||
    !(await authorizeOrderCustomer(
      order,
      request.cookies.get(ORDER_ACCESS_COOKIE)?.value,
    ))
  ) {
    return NextResponse.json(
      { success: false, message: "Order is unavailable" },
      { status: 404 },
    );
  }
  if (order.order_status !== "pending")
    return NextResponse.json(
      {
        success: false,
        code: "NOT_ELIGIBLE",
        message:
          order.order_status === "confirmed"
            ? "Order is already confirmed"
            : "Order cannot be confirmed",
      },
      { status: 409 },
    );

  const now = new Date();
  const latest = (await OrderConfirmationOtpModel.findOne({
    order_id: order._id,
    invalidated_at: null,
  })
    .sort({ createdAt: -1 })
    .lean()) as { sent_at: Date } | null;
  if (
    latest &&
    now.getTime() - new Date(latest.sent_at).getTime() <
      settings.resend_cooldown_seconds * 1000
  ) {
    const retryAfter = Math.ceil(
      (settings.resend_cooldown_seconds * 1000 -
        (now.getTime() - new Date(latest.sent_at).getTime())) /
        1000,
    );
    return NextResponse.json(
      {
        success: false,
        code: "COOLDOWN",
        message: "Please wait before requesting another code",
        retryAfter,
      },
      { status: 429 },
    );
  }
  const hourAgo = new Date(now.getTime() - 3600000);
  const requestIpHash = crypto
    .createHash("sha256")
    .update(request.headers.get("x-forwarded-for") || "unknown")
    .digest("hex");
  if (
    (await OrderConfirmationOtpModel.countDocuments({
      $or: [{ order_id: order._id }, { request_ip_hash: requestIpHash }],
      createdAt: { $gte: hourAgo },
    })) >= settings.max_requests_per_hour
  ) {
    return NextResponse.json(
      {
        success: false,
        code: "RATE_LIMITED",
        message: "Too many verification requests. Please try again later.",
      },
      { status: 429 },
    );
  }

  const customer = (await CustomerModel.findById(order.customer)
    .select("phone")
    .lean()) as { phone?: string } | null;
  if (!customer?.phone)
    return NextResponse.json(
      { success: false, message: "Order phone number is unavailable" },
      { status: 409 },
    );
  const otp = generateOtp();
  await OrderConfirmationOtpModel.updateMany(
    { order_id: order._id, consumed_at: null, invalidated_at: null },
    { $set: { invalidated_at: now } },
  );
  const challenge = await OrderConfirmationOtpModel.create({
    order_id: order._id,
    customer_id: order.customer,
    otp_hash: hashOtp(id, otp),
    expires_at: new Date(now.getTime() + settings.otp_expiry_seconds * 1000),
    max_attempts: settings.max_verification_attempts,
    sent_at: now,
    request_ip_hash: requestIpHash,
  });
  const sms = await sendSMS({
    phoneNumber: formatPhoneNumber(customer.phone),
    customMessage: `Your order confirmation code is ${otp}. It expires in ${Math.ceil(settings.otp_expiry_seconds / 60)} minutes. Do not share this code.`,
  });
  if (!sms.success) {
    await OrderConfirmationOtpModel.findByIdAndUpdate(challenge._id, {
      invalidated_at: new Date(),
    });
    return NextResponse.json(
      {
        success: false,
        code: "SMS_FAILED",
        message: "We could not send the verification code. Please try again.",
      },
      { status: 503 },
    );
  }
  return NextResponse.json({
    success: true,
    data: {
      maskedPhone: maskPhone(customer.phone),
      expiresIn: settings.otp_expiry_seconds,
      resendAfter: settings.resend_cooldown_seconds,
    },
  });
}
