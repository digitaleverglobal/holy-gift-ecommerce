import { connectToDatabase } from "@/database/db";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { DeliveryChargeModel } from "@/features/admin/deliveryPartners/schema/deliveryChargeSchema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";

import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { StatusCodes } from "http-status-codes";
import { NextRequest } from "next/server";
import z from "zod";

// ---------------- Validation Schema ----------------
const orderValidationSchema = z.object({
  phone: z.string().min(11, "Phone number must be at least 11 digits"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  address: z.string().optional(),
  name: z.string().optional(),
  district: z.string().optional(),
  items: z
    .array(
      z.object({
        product_variant_id: z.string(),
        quantity: z.number().min(1),
        unit_price: z.number().min(0),
      })
    )
    .min(1, "At least one item is required"),
  order_source: z.string().nullable().optional(),
  order_tag: z.string().nullable().optional(),
  customer_tag: z.string().nullable().optional(),
  payment_method: z
    .string()
    .refine(
      (val) => ["cod", "bkash", "sslcommerz"].includes(val),
      "Invalid payment method"
    ),
  delivery_location: z.enum(["inside_dhaka", "outside_dhaka"]),
});

// ---------------- API Route ----------------
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const payload = await validateRequestBody(request, orderValidationSchema);

    // ---------------- Normalize Phone ----------------
    const localMsisdn = payload.phone
      .replace("-", "")
      .replace("+", "")
      .replace(" ", "")
      .replace(/^\+88/, "");

    if (!/^(01[3-9]\d{8})$/.test(localMsisdn)) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid Bangladeshi phone number."
      );
    }
    const normalizedPhone = "+88" + localMsisdn;

    // ---------------- Upsert Customer ----------------
    const customer = await CustomerModel.findOneAndUpdate(
      { phone: normalizedPhone },
      {
        $set: {
          name: payload.name,
          email: payload.email || `${Date.now()}@gmail.com`,
        },
        $inc: { total_order: 1 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    // ---------------- Payment Gateway ----------------
    const gateway = await PaymentGatewayModel.findOne({
      type: payload.payment_method,
      status: "active",
    }).lean();
    if (!gateway) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Selected payment method is unavailable."
      );
    }

    // ---------------- Delivery Charge ----------------
    const delivery = await DeliveryChargeModel.findOne({
      location: payload.delivery_location,
      status: "active",
    }).lean();
    if (!delivery) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Selected delivery option is unavailable."
      );
    }

    // ---------------- Client IP ----------------
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      undefined;

    // ---------------- Create / Update Incomplete Order ----------------
    // ---------------- Create / Update Incomplete Order ----------------
    const incompleteOrder = await IncompleteOrderModel.findOneAndUpdate(
      { customer: customer._id, status: "pending" }, // filter: one active lead per customer
      {
        $set: {
          customer: customer._id,
          phone: normalizedPhone,
          items: payload.items.map((i) => ({
            product_variant_id: i.product_variant_id,
            quantity: i.quantity,
            unit_price: i.unit_price,
            subtotal: i.quantity * i.unit_price,
          })),
          delivery_option: payload.delivery_location,
          payment_method: payload.payment_method,
          address: payload.address,
          district: payload.district || "",
          user_ip: clientIp,
          notes: "",
          status: "new",
        },
        $setOnInsert: {
          assign_to: null, // only set to null if this is a new document
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return createSuccessResponse(incompleteOrder);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const url = new URL(req.url);
    const params = url.searchParams;

    // Build the filter object
    const filter: any = {};

    // Date range filter for createdAt
    const from = params.get("from");
    const to = params.get("to");
    if (from || to) {
      filter.createdAt = {};
      if (from) {
        filter.createdAt.$gte = new Date(from);
      }
      if (to) {
        // Set to end of day for 'to' date
        const toDate = new Date(to);
        toDate.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = toDate;
      }
    }

    // Status filter
    const status = params.get("status");
    if (status && status !== "all") {
      filter.status = status;
    }

    // Fetch filtered orders
    const allOrders = await IncompleteOrderModel.find(filter)
      .populate("assign_to")
      .populate("items.product_variant_id");

    return createSuccessResponse(allOrders);
  } catch (error) {
    return handleApiError(error);
  }
}
