import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { StatusCodes } from "http-status-codes";
import { sslCommerzInit } from "@/lib/payment/sslcommerz";
import { z } from "zod";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { connectToDatabase } from "@/database/db";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { DeliveryChargeModel } from "@/features/admin/deliveryPartners/schema/deliveryChargeSchema";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import { checkBlacklist } from "@/features/admin/ip-mobile-blocked/actions/checkBlackListed";

const orderValidationSchema = z.object({
  phone: z.string().min(11, "Phone number must be at least 11 digits"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  address: z.string().min(5, "Address must be at least 5 characters"),
  name: z.string().min(2, "Name must be at least 2 characters"),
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
  device_id: z.string().nullable().optional(),
  order_status: z
    .string()
    .refine(
      (val) =>
        ["pending", "processing", "confirmed", "hold", "cancelled"].includes(
          val
        ),
      "Invalid order status"
    )
    .default("pending"),
  payment_method: z
    .string()
    .refine(
      (val) => ["cod", "bkash", "sslcommerz"].includes(val),
      "Invalid payment method"
    ),
  payment_status: z.enum(["unpaid", "partial", "paid", "refunded"]).optional(),
  subtotal: z.number().min(0),
  delivery_location: z.enum(["inside_dhaka", "outside_dhaka"]),
});

export type IOrderType = z.infer<typeof orderValidationSchema>;

function hoursAgo(n: number) {
  const d = new Date();
  d.setHours(d.getHours() - n);
  return d;
}

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const payload = await validateRequestBody(request, orderValidationSchema);

    // Get client IP for blacklist checking
    const clientIp =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      request.headers.get("cf-connecting-ip") ||
      undefined;

    // Normalize and validate Bangladeshi phone numbers
    const localMsisdn = payload.phone.replace(/^\+88/, "");
    if (!/^(01[3-9]\d{8})$/.test(localMsisdn)) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "Invalid Bangladeshi phone number."
      );
    }
    const normalizedPhone = "+88" + localMsisdn;

    // Simple blacklist check - if blocked, return user-friendly message
    const blacklistResult = await checkBlacklist(clientIp, normalizedPhone);
    if (blacklistResult.success && blacklistResult.isBlocked) {
      return createSuccessResponse(
        {
          blocked: true,
          type: blacklistResult.blockedType,
          message:
            "Your account has been temporarily restricted. Please contact our customer support team for assistance.",
          supportPhone: "+880 17 195 50005",
          supportEmail: "support@holygift.com.bd",
        },
        StatusCodes.FORBIDDEN,
        "Order blocked - Contact customer support"
      );
    }

    // Upsert customer by phone
    const customer = await CustomerModel.findOneAndUpdate(
      { phone: normalizedPhone },
      {
        $set: { name: payload.name, email: payload.email || undefined },
        $inc: { total_order: 1 },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    // 🟢 Check if customer is manually or permanently blocked
    if (
      customer.block_info?.status === "manually_blocked" ||
      customer.block_info?.status === "permanent"
    ) {
      return createSuccessResponse(
        {
          blocked: true,
          type: customer.block_info.status,
          message:
            "Your account is blocked. Please contact support for assistance.",
          supportPhone: "+880 17 195 50005",
          supportEmail: "support@holygift.com.bd",
        },
        StatusCodes.FORBIDDEN,
        "Order blocked - Permanent or manual block"
      );
    }

    // 🟢 Step 2: Skip block check for whitelisted customers
    if (customer.block_info?.status === "whitelisted") {
      console.log(
        `✅ Customer ${customer.phone} is whitelisted, skipping block check.`
      );
    } else {
      // 🟠 Step 3: Run dynamic block evaluation (using evaluateBlockStatus)
      const wasBlocked = await customer.evaluateBlockStatus({
        device_id: payload.device_id, // optional, pass from frontend if available
        ip_address: clientIp,
        phone_number: normalizedPhone,
      });

      if (wasBlocked) {
        return createSuccessResponse(
          {
            blocked: true,
            type: "auto_blocked",
            message:
              "Your account has been temporarily restricted due to frequent orders. Please try again later or contact support.",
            supportPhone: "+880 17 195 50005",
            supportEmail: "support@holygift.com.bd",
          },
          StatusCodes.FORBIDDEN,
          "Order blocked - Auto rule triggered"
        );
      }
    }

    // Resolve payment gateway by type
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

    // Resolve delivery charge by selected location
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

    // Compute totals from items
    const shipping_charge = Number(delivery.amount || 0);
    const computedSubtotal = payload.items.reduce((total, item) => {
      return total + item.quantity * item.unit_price;
    }, 0);
    const subtotal = Math.max(computedSubtotal, Number(payload.subtotal || 0)); // Use computed or provided
    const grand_total = Math.max(0, subtotal + shipping_charge);

    let advance_payment = 0;
    if (gateway.type === "cod") {
      advance_payment = 0;
    } else {
      const opt = gateway.charge_option as
        | "full_payment"
        | "delivery_charge_only"
        | "percentage"
        | "fixed_amount"
        | undefined;
      if (!opt || opt === "full_payment") {
        advance_payment = grand_total;
      } else if (opt === "delivery_charge_only") {
        advance_payment = shipping_charge;
      } else if (opt === "percentage") {
        const p = Math.max(
          0,
          Math.min(100, Number(gateway.percentage_value || 0))
        );
        advance_payment = Math.round((grand_total * p) / 100);
      } else if (opt === "fixed_amount") {
        advance_payment = Math.max(
          0,
          Math.min(grand_total, Number(gateway.fixed_amount || 0))
        );
      }
    }

    const due_amount = grand_total;

    // Capture client IP
    // const clientIp =
    //   request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    //   request.headers.get("x-real-ip") ||
    //   undefined;
    const orderSource = await OrderSourceModel.findOne({
      is_default: true,
    });

    let isDuplicate = false;

    // Duplicate rule: same customer, pending order within 12 hours
    if (customer) {
      const pendingRecent = await OrderModel.exists({
        customer: customer._id,
        createdAt: { $gte: hoursAgo(24) },
      });
      if (pendingRecent) {
        isDuplicate = true;
      }
    }
    // Create order from body data
    const order = await OrderModel.create({
      customer: customer._id,
      shipping_address: payload.address,
      district: payload.district || "",
      delivery_location: payload.delivery_location,
      user_ip: clientIp,
      invoice_id: `HG-${Date.now().toString().slice(-6)}`,
      order_type: "online",

      order_source: orderSource?._id,
      order_tag: payload.order_tag,
      customer_tag: payload.customer_tag,

      is_duplicate: isDuplicate,
      order_status: payload.order_status,
      payment_method: gateway._id,
      payment_status: payload.payment_status || "unpaid",

      shipping_charge,
      subtotal,
      discount_type: "none",
      discount_amount: 0,
      grand_total,
      advance_payment,
      due_amount,
    });

    // Create order items
    const orderItems = await Promise.all(
      payload.items.map(async (item) => {
        const itemSubtotal = item.quantity * item.unit_price;
        return await OrderItemModel.create({
          order_id: order._id,
          product_variant_id: item.product_variant_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: itemSubtotal,
          discount_type: "none",
          discount_amount: 0,
          grand_total: itemSubtotal, // Item total after discount
        });
      })
    );

    // 🟢 Remove the whole incomplete order if no items remain
    await IncompleteOrderModel.deleteMany({
      customer: customer._id,
      product_id: { $in: payload.items.map((i) => i.product_variant_id) },
    });

    // If online payment with advance, initiate payment gateway
    if (gateway.type === "sslcommerz" && advance_payment > 0) {
      const result = await sslCommerzInit(
        {
          ...payload,
          product_variant_id: payload.items.map(
            (item) => item.product_variant_id
          ),
          advance_payment,
          order_id: order._id.toString(),
          phone: normalizedPhone,
          grand_total,
        },
        gateway.store_id || "",
        gateway.store_password || ""
      );
      // }, env.SSLCOMMERZ_STORE_ID, env.SSLCOMMERZ_STORE_PASSWORD);

      if (result?.tran_id) {
        await OrderModel.updateOne(
          { _id: order._id },
          { $set: { transaction_id: result.tran_id } }
        );
      }
      return createSuccessResponse(result);
    }

    // If bKash payment with advance, initiate bKash payment
    if (gateway.type === "bkash" && advance_payment > 0) {
      try {
        const bkashResponse = await fetch(
          `${process.env.NEXT_PUBLIC_BASE_URL}/api/payment/bkash/create`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              amount: advance_payment,
              order_id: order._id.toString(),
              gateway: {
                username: gateway.username,
                password: gateway.password,
                app_key: gateway.app_key,
                app_secret: gateway.app_secret,
              },
            }),
          }
        );

        const bkashResult = await bkashResponse.json();

        if (bkashResult.success && bkashResult.data?.bkashURL) {
          // Update order with bKash payment details
          await OrderModel.updateOne(
            { _id: order._id },
            {
              $set: {
                transaction_id:
                  bkashResult.data.paymentID || `bkash-${Date.now()}`,
                payment_gateway_data: {
                  gateway: "bkash",
                  payment_id: bkashResult.data.paymentID,
                  redirect_url: bkashResult.data.bkashURL,
                },
              },
            }
          );

          return createSuccessResponse({
            order_id: order._id,
            bkashURL: bkashResult.data.bkashURL,
            paymentID: bkashResult.data.paymentID,
          });
        } else {
          throw new Error(
            bkashResult.message || "Failed to initialize bKash payment"
          );
        }
      } catch (bkashError) {
        console.error("bKash payment initialization failed:", bkashError);
        // Continue with COD-like behavior or return error
        return createSuccessResponse(
          null,
          StatusCodes.BAD_REQUEST,
          "Failed to initialize bKash payment. Please try again."
        );
      }
    }

    return createSuccessResponse({ order_id: order._id });
  } catch (error) {
    return handleApiError(error);
  }
}
