import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  NotFoundError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import mongoose from "mongoose";
import { ProductVariantModel } from "@/database/models";

// Return order validation schema
const returnOrderSchema = z.object({
  order_id: z.string().min(1, "Order ID is required"),
  items: z
    .array(
      z.object({
        order_item_id: z.string().min(1, "Order item ID is required"),
        return_quantity: z
          .number()
          .int()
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

    // Validate request body
    const returnData = await validateRequestBody(request, returnOrderSchema);

    // Connect to database
    await connectToDatabase();

    // Find the order
    const order = await OrderModel.findById(returnData.order_id).lean();

    if (!order) {
      throw new NotFoundError("Order not found");
    }

    // Get order items separately
    const orderItems = await OrderItemModel.find({
      order_id: returnData.order_id,
    })
      .populate({
        path: "product_variant_id",
        populate: {
          path: "product_id",
          select: "title",
        },
      })
      .lean();

    // Verify this is a POS order
    if (order.order_type !== "pos") {
      throw new BadRequestError(
        "Only POS orders can be returned through this endpoint"
      );
    }

    // Start MongoDB transaction
    const mongoSession = await mongoose.startSession();

    try {
      await mongoSession.withTransaction(async () => {
        // Process each return item
        for (const returnItem of returnData.items) {
          // Find the order item
          const orderItem = orderItems.find(
            (item: any) => item._id.toString() === returnItem.order_item_id
          );

          if (!orderItem) {
            throw new BadRequestError(
              `Order item ${returnItem.order_item_id} not found`
            );
          }

          // Check if return quantity is valid
          const currentReturnQuantity = orderItem.return_quantity || 0;
          const availableForReturn = orderItem.quantity - currentReturnQuantity;

          if (returnItem.return_quantity > availableForReturn) {
            throw new BadRequestError(
              `Cannot return ${returnItem.return_quantity} items. Available for return: ${availableForReturn}`
            );
          }

          // Update order item with return information
          await OrderItemModel.findByIdAndUpdate(
            returnItem.order_item_id,
            {
              $inc: { return_quantity: returnItem.return_quantity },
              $set: {
                return_reason: returnItem.return_reason || null,
                return_date: new Date(),
                updated_at: new Date(),
              },
            },
            { session: mongoSession }
          );

          // Update product variant stock (add back to inventory)
          const productVariantId =
            typeof orderItem.product_variant_id === "object"
              ? orderItem.product_variant_id._id
              : orderItem.product_variant_id;

          const productVariant = await ProductVariantModel.findById(
            productVariantId
          );

          if (productVariant) {
            await ProductVariantModel.findByIdAndUpdate(
              productVariantId,
              {
                $inc: { stock: returnItem.return_quantity },
                $set: { updated_at: new Date() },
              },
              { session: mongoSession }
            );
          }
        }

        // Calculate new order totals with proper discount distribution
        const updatedItems = await OrderItemModel.find({
          _id: { $in: orderItems.map((item: any) => item._id) },
        }).session(mongoSession);

        let newSubtotal = 0;
        let totalReturnAmount = 0;

        // Calculate order-level discount per item
        const orderLevelDiscountPerItem =
          (order.discount_amount || 0) / orderItems.length;

        updatedItems.forEach((item) => {
          const remainingQuantity = item.quantity - (item.return_quantity || 0);
          const returnQuantity = item.return_quantity || 0;

          // Item-level discount
          const itemDiscountAmount = item.discount_amount || 0;
          const itemDiscountPerUnit = itemDiscountAmount / item.quantity;

          // Total discount per unit (item + order level)
          const totalDiscountPerUnit =
            itemDiscountPerUnit + orderLevelDiscountPerItem / item.quantity;

          // Calculate actual selling price per unit
          const actualSellingPricePerUnit =
            item.unit_price - totalDiscountPerUnit;

          // Remaining order value
          newSubtotal += actualSellingPricePerUnit * remainingQuantity;

          // Return amount (actual amount paid for returned items)
          totalReturnAmount += actualSellingPricePerUnit * returnQuantity;
        });

        // Update order with new totals and return status
        const hasFullReturn = updatedItems.every(
          (item) => (item.return_quantity || 0) >= item.quantity
        );
        const hasPartialReturn = updatedItems.some(
          (item) => (item.return_quantity || 0) > 0
        );

        let newOrderStatus = order.order_status;
        if (hasFullReturn) {
          newOrderStatus = "returned";
        } else if (hasPartialReturn) {
          newOrderStatus = "partially_returned";
        }

        await OrderModel.findByIdAndUpdate(
          returnData.order_id,
          {
            subtotal: Math.round(newSubtotal),
            grand_total: Math.round(newSubtotal), // Assuming no additional charges
            order_status: newOrderStatus,
            return_amount: Math.round(totalReturnAmount),
            return_note: returnData.note || null,
            return_processed_by: session.user._id,
            return_processed_at: new Date(),
            updated_at: new Date(),
          },
          { session: mongoSession }
        );
      });

      // Success response
      return createSuccessResponse(
        {
          message: "Return processed successfully",
          order_id: returnData.order_id,
          return_amount: Math.round(
            returnData.items.reduce((total, item) => {
              const orderItem = orderItems.find(
                (oi: any) => oi._id.toString() === item.order_item_id
              );
              return (
                total +
                (orderItem ? orderItem.unit_price * item.return_quantity : 0)
              );
            }, 0)
          ),
        },
        StatusCodes.OK
      );
    } finally {
      await mongoSession.endSession();
    }
  } catch (error) {
    console.error("Return processing error:", error);
    return handleApiError(error);
  }
}
