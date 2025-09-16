import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { StatusCodes } from "http-status-codes";
import { sslCommerzInit } from "@/lib/payment/sslcommerz";
import { z } from "zod";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { connectToDatabase } from "@/database/db";

const orderValidationSchema = z.object({
  phone: z.string().min(11, "Phone number must be at least 11 digits"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  address: z.string().min(5, "Address must be at least 5 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  district: z.string().min(2, "District must be at least 2 characters"),
  product_variant_id: z
    .array(z.string())
    .min(1, "At least one item is required"),
  order_source: z.string().nullable().optional(),
  order_tag: z.string().nullable().optional(),
  customer_tag: z.string().nullable().optional(),
  order_status: z
    .string()
    .refine(
      (val) =>
        ["pending", "processing", "confirmed", "hold", "cancelled"].includes(
          val
        ),
      "Invalid order status"
    ),
  payment_method: z
    .string()
    .refine(
      (val) => ["cod", "bkash", "sslcommerz", "nagad"].includes(val),
      "Invalid payment method"
    ),
  payment_status: z.enum(["unpaid", "partial", "paid", "refunded"]).optional(),
  subtotal: z.number().min(0),
  shipping_charge: z.number().min(0),
  advance_payment: z.number().min(0).default(0),
  grand_total: z.number().min(0),

  payment_option: z.string(),
});
export type IOrderType = z.infer<typeof orderValidationSchema>;

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const payload = await validateRequestBody(request, orderValidationSchema);

    if (!payload || payload.payment_option !== "sslcommerz") {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid or missing payment option."
      );
    }

    const phoneRaw = payload.phone;
    if (phoneRaw.startsWith("0")) {
      payload.phone = "+88" + phoneRaw;
    }
    if (!phoneRaw.match(/^(01[3-9]\d{8})$/)) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid Bangladeshi phone number."
      );
    }

    // Upsert customer by phone
    const customer = await CustomerModel.findOneAndUpdate(
      { phone: payload.phone },
      {
        name: payload.name,
        email: payload.email || undefined,
        total_orders: { $inc: 1 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    // Compute derived amounts
    const due_amount = Math.max(
      0,
      payload.grand_total - (payload.advance_payment ?? 0)
    );

    // Capture client IP
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      undefined;

    // Create order from body data
    const order = await OrderModel.create({
      customer: customer._id,
      shipping_address: payload.address,
      district: payload.district,
      user_ip: clientIp,

      order_source: payload.order_source,
      order_tag: payload.order_tag,
      customer_tag: payload.customer_tag,

      is_duplicate: false,
      order_status: payload.order_status,
      payment_method: payload.payment_method,
      payment_status: payload.payment_status || "unpaid",

      shipping_charge: payload.shipping_charge,
      subtotal: payload.subtotal,
      discount_type: "none",
      discount_amount: 0,
      grand_total: payload.grand_total,
      advance_payment: payload.advance_payment ?? 0,
      due_amount,
    });

    // Kick off SSLCommerz payment session
    const result = await sslCommerzInit({
      ...payload,
      order_id: order._id.toString(),
    });

    return createSuccessResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}
