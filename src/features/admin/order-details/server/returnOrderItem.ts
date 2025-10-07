"use server";

import { connectToDatabase } from "@/database/db";
import { OrderItemModel, OrderModel } from "@/database/models";
import { headers } from "next/headers";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";

interface ReturnOrderItemParams {
  orderId: string;
  orderItemId: string;
  returnQuantity: number;
  returnReason: string;
}

interface ReturnOrderItemResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: {
    originalItem: any;
    returnedItem: any;
  };
}

export const returnOrderItem = async ({
  orderId,
  orderItemId,
  returnQuantity,
  returnReason,
}: ReturnOrderItemParams): Promise<ReturnOrderItemResponse> => {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    await connectToDatabase();

    // 🔹 VALIDATE INPUT
    if (!orderId || !orderItemId) {
      return {
        success: false,
        error: "Order ID and Order Item ID are required",
      };
    }

    if (!returnQuantity || returnQuantity <= 0) {
      return {
        success: false,
        error: "Return quantity must be greater than 0",
      };
    }

    if (!returnReason || returnReason.trim().length === 0) {
      return { success: false, error: "Return reason is required" };
    }

    if (returnReason.length > 500) {
      return {
        success: false,
        error: "Return reason cannot exceed 500 characters",
      };
    }

    // 🔹 VERIFY ORDER EXISTS
    const order = await OrderModel.findById(orderId);
    if (!order) {
      return { success: false, error: "Order not found" };
    }

    // 🔹 FIND ORDER ITEM
    const orderItem = await OrderItemModel.findOne({
      _id: orderItemId,
      order_id: orderId,
    }).populate("product_variant_id");

    if (!orderItem) {
      return { success: false, error: "Order item not found" };
    }

    // 🔹 VALIDATE RETURN QUANTITY
    const availableQuantity =
      orderItem.quantity - (orderItem.return_quantity || 0);
    if (returnQuantity > availableQuantity) {
      return {
        success: false,
        error: `Cannot return ${returnQuantity} items. Available quantity: ${availableQuantity}`,
      };
    }

    // 🔹 UPDATE ORDER ITEM WITH RETURN INFO
    const updatedOrderItem = await OrderItemModel.findByIdAndUpdate(
      orderItemId,
      {
        $inc: { return_quantity: returnQuantity },
        $set: {
          return_status:
            returnQuantity === orderItem.quantity ? "completed" : "requested",
          return_reason: returnReason,
          return_date: new Date(),
        },
      },
      { new: true }
    ).populate("product_variant_id");

    if (!updatedOrderItem) {
      return { success: false, error: "Failed to update order item" };
    }

    // 🔹 CALCULATE RETURN AMOUNT
    const returnAmount = returnQuantity * orderItem.unit_price;
    const returnDiscountAmount =
      (orderItem.discount_amount || 0) * (returnQuantity / orderItem.quantity);

    // 🔹 UPDATE ORDER TOTALS
    await OrderModel.findByIdAndUpdate(orderId, {
      $inc: {
        return_amount: returnAmount - returnDiscountAmount,
      },
      $set: {
        updated_at: new Date(),
        return_processed_by: session.user._id,
        return_processed_at: new Date(),
      },
    });

    // 🔹 ACTIVITY LOGGING
    const headerList = await headers();
    const req = { headers: headerList };

    const productVariant = orderItem.product_variant_id as any;
    const productName = productVariant?.product_id?.title || "Unknown Product";
    const variantSKU = productVariant?.SKU || "N/A";

    await logUserActivity(req, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "update",
      entityType: "Order",
      entityId: orderId,
      description: `Returned ${returnQuantity} units of ${productName} (${variantSKU}) from order`,
      metadata: {
        orderId,
        orderItemId,
        productName,
        variantSKU,
        returnQuantity,
        returnReason,
        returnAmount: returnAmount - returnDiscountAmount,
        returnedBy: session.user.name || session.user.email,
        returnedById: session.user.id,
        returnedAt: new Date().toISOString(),
        actionType: "order_item_return",
        originalQuantity: orderItem.quantity,
        remainingQuantity: orderItem.quantity - returnQuantity,
        returnStatus:
          returnQuantity === orderItem.quantity ? "completed" : "requested",
      },
    });

    console.log(
      `✅ Order item return processed: ${returnQuantity} units of ${productName} (${variantSKU}) returned by ${
        session.user.name || session.user.email
      }`
    );

    return {
      success: true,
      message: `Successfully returned ${returnQuantity} units`,
      data: {
        originalItem: {
          id: orderItem._id.toString(),
          quantity: orderItem.quantity,
          returnQuantity: orderItem.return_quantity || 0,
          unitPrice: orderItem.unit_price,
        },
        returnedItem: {
          id: updatedOrderItem._id.toString(),
          quantity: updatedOrderItem.quantity,
          returnQuantity: updatedOrderItem.return_quantity || 0,
          returnStatus: updatedOrderItem.return_status,
          returnReason: updatedOrderItem.return_reason,
          returnDate: updatedOrderItem.return_date?.toISOString(),
          unitPrice: updatedOrderItem.unit_price,
        },
      },
    };
  } catch (error) {
    console.error("❌ Error processing order item return:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to process return",
    };
  }
};
