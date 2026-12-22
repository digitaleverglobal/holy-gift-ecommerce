import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { POSSessionModel } from "@/features/admin/pos/schema/posSchema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { formatPhoneNumber } from "@/features/admin/sms/utils/phoneNumberUtils";
import mongoose from "mongoose";
import { generateInvoiceId } from "@/lib/orders/invoiceId";

const createPOSOrderSchema = z.object({
  pos_session_id: z.string().min(1, "POS session ID is required"),
  customer: z.object({
    name: z.string().min(1, "Customer name is required"),
    phone: z.string().min(11, "Phone number must be at least 11 digits"),
    district: z.string().min(1, "District is required"),
    address: z.string().min(1, "Address is required"),
    notes: z.string().optional(),
  }),
  items: z
    .array(
      z.object({
        product_variant_id: z.string().min(1, "Product variant ID is required"),
        quantity: z.number().min(1, "Quantity must be at least 1"),
        unit_price: z.number().min(0, "Unit price must be at least 0"),
        discount_percentage: z.number().min(0).max(100).default(0),
      })
    )
    .min(1, "At least one item is required"),
  payment: z.object({
    method: z.string().min(1, "Payment method is required"),
    amount_paid: z.number().min(0, "Amount paid must be at least 0"),
    total_discount: z.number().min(0).default(0),
  }),
  staff_note: z.string().optional(),
});

const returnOrderItemSchema = z.object({
  order_id: z.string().min(1, "Order ID is required"),
  items: z
    .array(
      z.object({
        order_item_id: z.string().min(1, "Order item ID is required"),
        return_quantity: z
          .number()
          .min(1, "Return quantity must be at least 1"),
        return_reason: z.string().optional(),
      })
    )
    .min(1, "At least one item is required for return"),
  note: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Check URL path to determine operation
    const url = new URL(request.url);
    const isReturnOperation = url.pathname.includes("/return");

    if (isReturnOperation) {
      return handleReturnOrder(request, session);
    } else {
      return handleCreateOrder(request, session);
    }
  } catch (error) {
    return handleApiError(error);
  }
}

async function handleCreateOrder(request: NextRequest, session: any) {
  // Validate request body
  const orderData = await validateRequestBody(request, createPOSOrderSchema);
  console.log(orderData, "<orderData>");
  // Connect to database
  await connectToDatabase();

  // Verify POS session exists and is active
  const posSession = await POSSessionModel.findOne({
    _id: orderData.pos_session_id,
    opened_by: session.user._id,
    status: "open",
  });

  if (!posSession) {
    throw new BadRequestError("Active POS session not found");
  }

  // Start transaction
  const mongoSession = await mongoose.startSession();
  let result;

  try {
    result = await mongoSession.withTransaction(async () => {
      // Find or create customer
      let customer = await CustomerModel.findOne({
        $or: [
          { phone: orderData.customer.phone },
          { alternative_phone: orderData.customer.phone },
        ],
      }).session(mongoSession);

      if (!customer) {
        customer = await CustomerModel.create(
          [
            {
              name: orderData.customer.name,
              phone: orderData.customer.phone,
              district: orderData.customer.district,
              address: orderData.customer.address,
              notes: orderData.customer.notes,
              status: "active",
              joined: new Date(),
            },
          ],
          { session: mongoSession }
        );
        customer = customer[0];
      }

      // Validate product variants and check stock
      const variantIds = orderData.items.map((item) => item.product_variant_id);
      const variants = await ProductVariantModel.find({
        _id: { $in: variantIds },
      }).session(mongoSession);

      if (variants.length !== variantIds.length) {
        throw new BadRequestError("Some product variants not found");
      }

      // Check stock availability
      for (const item of orderData.items) {
        const variant = variants.find(
          (v) => v._id.toString() === item.product_variant_id
        );
        if (!variant) {
          throw new BadRequestError(
            `Product variant ${item.product_variant_id} not found`
          );
        }
        // if (variant.stock < item.quantity) {
        //   throw new BadRequestError(
        //     `Insufficient stock for ${variant.SKU}. Available: ${variant.stock}, Required: ${item.quantity}`
        //   );
        // }
      }

      // Calculate totals
      let subtotal = 0;
      const orderItems = orderData.items.map((item) => {
        const itemSubtotal = item.unit_price * item.quantity;
        const discountAmount = (itemSubtotal * item.discount_percentage) / 100;
        const grandTotal = itemSubtotal - discountAmount;
        subtotal += grandTotal;

        return {
          product_variant_id: item.product_variant_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          subtotal: itemSubtotal,
          discount_type: item.discount_percentage > 0 ? "percentage" : "none",
          discount_amount: discountAmount,
          grand_total: grandTotal,
        };
      });

      const totalDiscount = orderData.payment.total_discount || 0;
      const finalTotal = subtotal - totalDiscount;

      // Find payment gateway by type (defaulting to 'cod' for POS)
      const paymentGateway = await PaymentGatewayModel.findOne({
        type: "cod",
        status: "active",
      });

      if (!paymentGateway) {
        throw new BadRequestError(
          `Payment method '${orderData.payment.method}' not found or inactive`
        );
      }

      // Create order
      const order = await OrderModel.create(
        [
          {
            customer: customer._id,
            shipping_address: orderData.customer.address,
            district: orderData.customer.district,
            invoice_id: await generateInvoiceId({ prefix: "HG" }),
            order_type: "pos",
            pos_id: orderData.pos_session_id,
            order_status: "confirmed",
            confirmed_at: new Date(),
            payment_method: paymentGateway._id,
            payment_status:
              orderData.payment.amount_paid >= finalTotal ? "paid" : "partial",
            subtotal,
            discount_type: totalDiscount > 0 ? "amount" : "none",
            discount_amount: totalDiscount,
            grand_total: finalTotal,
            paid_amount: orderData.payment.amount_paid,
            due_amount: Math.max(0, finalTotal - orderData.payment.amount_paid),
            staff_note: orderData.staff_note,
            created_by: session.user._id,
          },
        ],
        { session: mongoSession }
      );

      // Create order items
      const orderItemsData = orderItems.map((item) => ({
        ...item,
        order_id: order[0]._id,
      }));

      await OrderItemModel.create(orderItemsData, {
        session: mongoSession,
        ordered: true,
      });

      // Update product variant stock
      for (const item of orderData.items) {
        await ProductVariantModel.findByIdAndUpdate(
          item.product_variant_id,
          { $inc: { stock: -item.quantity } },
          { session: mongoSession }
        );
      }

      // Update customer order count
      await CustomerModel.findByIdAndUpdate(
        customer._id,
        { $inc: { total_order: 1 } },
        { session: mongoSession }
      );

      // Log user activity
      await logUserActivity(request, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "create",
        entityType: "pos-order",
        entityId: order[0]._id.toString(),
        description: `Created POS order for customer ${customer.name} (${customer.phone})`,
        ipAddress:
          request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
          "unknown",
        userAgent: request.headers.get("user-agent") || "unknown",
        metadata: {
          customer_name: customer.name,
          customer_phone: customer.phone,
          items_count: orderData.items.length,
          total_amount: finalTotal,
          paid_amount: orderData.payment.amount_paid,
          pos_session_id: orderData.pos_session_id,
        },
      }).catch(console.error);

      // 🔹 SEND POS ORDER SMS TO CUSTOMER
      try {
        if (customer.phone && customer.name) {
          const formattedPhone = formatPhoneNumber(customer.phone);
          if (formattedPhone) {
            const smsResult = await sendSMS({
              templateKey: "pos_order",
              phoneNumber: formattedPhone,
              variables: {
                customer_name: customer.name,
                invoice_id: order[0].invoice_id || order[0]._id.toString(),
                total_amount: finalTotal.toFixed(2).toString(),
              },
            });

            if (smsResult.success) {
              console.log(
                `✅ POS order SMS sent successfully to ${formattedPhone}`
              );
            } else {
              console.warn(
                `⚠️ Failed to send POS order SMS: ${smsResult.message}`
              );
            }
          }
        }
      } catch (smsError) {
        console.error(
          `❌ Error sending POS order SMS for order ${order[0]._id}:`,
          smsError
        );
        // Don't throw - allow order creation to succeed even if SMS fails
      }

      return {
        order: order[0].toJSON(),
        customer: customer.toJSON(),
        message: "Order created successfully",
      };
    });

    return createSuccessResponse(result, StatusCodes.CREATED);
  } finally {
    await mongoSession.endSession();
  }
}

async function handleReturnOrder(request: NextRequest, session: any) {
  // Validate request body
  const returnData = await validateRequestBody(request, returnOrderItemSchema);

  // Connect to database
  await connectToDatabase();

  // Find the order
  const order = await OrderModel.findById(returnData.order_id)
    .populate("customer")
    .lean();

  if (!order) {
    throw new NotFoundError("Order not found");
  }

  // Start transaction
  const mongoSession = await mongoose.startSession();
  let result;

  try {
    result = await mongoSession.withTransaction(async () => {
      for (const returnItem of returnData.items) {
        // Find the order item
        const orderItem = await OrderItemModel.findById(
          returnItem.order_item_id
        ).session(mongoSession);

        if (!orderItem) {
          throw new NotFoundError(
            `Order item ${returnItem.order_item_id} not found`
          );
        }

        // Check if return quantity is valid
        const currentReturnQuantity = orderItem.return_quantity || 0;
        const availableQuantity = orderItem.quantity - currentReturnQuantity;

        if (returnItem.return_quantity > availableQuantity) {
          throw new BadRequestError(
            `Cannot return ${returnItem.return_quantity} items. Available for return: ${availableQuantity}`
          );
        }

        // Update order item with return information
        await OrderItemModel.findByIdAndUpdate(
          returnItem.order_item_id,
          {
            $inc: { return_quantity: returnItem.return_quantity },
            return_reason: returnItem.return_reason,
            return_status: "completed",
          },
          { session: mongoSession }
        );

        // Update product variant stock (add back returned items)
        await ProductVariantModel.findByIdAndUpdate(
          orderItem.product_variant_id,
          { $inc: { stock: returnItem.return_quantity } },
          { session: mongoSession }
        );
      }

      // Log user activity
      await logUserActivity(request, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "pos-return",
        entityId: returnData.order_id,
        description: `Processed return for order ${returnData.order_id}`,
        ipAddress:
          request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
          "unknown",
        userAgent: request.headers.get("user-agent") || "unknown",
        metadata: {
          order_id: returnData.order_id,
          returned_items: returnData.items.length,
          note: returnData.note,
        },
      }).catch(console.error);

      return {
        message: "Return processed successfully",
        order_id: returnData.order_id,
        returned_items: returnData.items.length,
      };
    });

    return createSuccessResponse(result);
  } finally {
    await mongoSession.endSession();
  }
}
