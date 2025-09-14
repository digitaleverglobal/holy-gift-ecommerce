import type { NextRequest, NextResponse } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { OrderCreateSchema } from "@/features/admin/orders/validation/orderValidation";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { StatusCodes } from "http-status-codes";
import { env } from "@/config";
import { sslCommerzInit } from "@/lib/payment/sslcommerz";
import { z } from "zod";
// import { initiateSslCommerzPayment } from "@/lib/payment/sslcommerz";

function parseDate(dateStr: string | null | undefined, fallback: Date) {
  if (!dateStr) return fallback;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? fallback : d;
}

// export async function POST(request: NextRequest, response: NextResponse) {
//   try {
//     await connectToDatabase();
//     const body = await request.json();
//     const validated = await validateRequestBody(
//       { json: async () => body } as any,
//       OrderCreateSchema
//     );
//     // Create order
//     const { items, ...orderData } = validated;
//     const order = new OrderModel(orderData);
//     await order.save();
//     // Create order items
//     const itemDocs = await Promise.all(
//       items.map(async (item) => {
//         const itemDoc = new OrderItemModel({ ...item, order_id: order._id });
//         await itemDoc.save();
//         return itemDoc.toJSON();
//       })
//     );
//     console.log(itemDocs);
//     // Initiate SSLCommerz payment if payment_method is sslcommerz
//     console.log(order);
//     let paymentUrl = null;
//     if (order.payment_method === "sslcommerz") {
//       paymentUrl = await initiateSslCommerzPayment(response);
//     }
//     // Attach items and paymentUrl to order response
//     const orderJson = order.toJSON();
//     const responseOrder = { ...orderJson, items: itemDocs, paymentUrl };
//     return createSuccessResponse(
//       responseOrder,
//       StatusCodes.CREATED,
//       paymentUrl
//         ? "Order created. Redirect to payment gateway."
//         : "Order created successfully."
//     );
//   } catch (error) {
//     return handleApiError(error);
//   }
// }
const orderValidationSchema = z.object({
  phone: z.string().min(11, "Phone number must be at least 11 digits"),
  email: z.string().email("Invalid email address"),
  address: z.string().min(5, "Address must be at least 5 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
  district: z.string().min(2, "District must be at least 2 characters"),
  product_variant_id: z
    .array(z.string())
    .min(1, "At least one item is required"),
  order_source: z.string().optional(),
  order_tag: z.string().optional(),
  customer_tag: z.string().optional(),
  order_status: z
    .string()
    .refine(
      (val) =>
        ["pending", "processing", "completed", "cancelled"].includes(val),
      "Invalid order status"
    ),
  payment_method: z
    .string()
    .refine(
      (val) => ["cod", "sslcommerz", "paypal"].includes(val),
      "Invalid payment method"
    ),
  payment_status: z.string().optional(),
  subtotal: z.number().min(0),
  shipping_charge: z.number().min(0),
  advance_payment: z.number().min(0),
  grand_total: z.number().min(0),

  payment_option: z.string(),
});
export type IOrderType = z.infer<typeof orderValidationSchema>;

export async function POST(request: NextRequest, response: NextResponse) {
  try {
    // Validate request body
    const paymentOption = await validateRequestBody(
      request,
      orderValidationSchema
    );
    console.log(paymentOption);
    if (!paymentOption || paymentOption.payment_option !== "sslcommerz") {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid or missing payment option."
      );
    }
    const result = await sslCommerzInit(paymentOption);
    return createSuccessResponse(result);
  } catch (error) {
    return handleApiError(error);
  }
}
