import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
import { z } from "zod";

const updateOrderItemSchema = z
  .object({
    quantity: z.number().min(1, "Quantity must be at least 1").optional(),
    unit_price: z.number().min(0, "Unit price must be non-negative").optional(),
    discount_amount: z
      .number()
      .min(0, "Discount must be non-negative")
      .optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field must be provided"
  );

// PATCH - Update order item quantity
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string; itemId: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }
    const missing = await missingPermissions([PERMISSIONS.ORDER.PRODUCT_EDIT]);
    if (missing.length > 0) {
      return NextResponse.json(
        { status: false, message: permissionDeniedMessage(missing) },
        { status: 403 }
      );
    }

    const body = await request.json();
    const validatedData = updateOrderItemSchema.parse(body);

    await connectToDatabase();
    const { itemId } = params;

    // Find the order item
    const orderItem = await OrderItemModel.findById(itemId);
    if (!orderItem) {
      return NextResponse.json(
        { status: false, message: "Order item not found" },
        { status: 404 }
      );
    }

    // Calculate new totals
    const unitPrice = validatedData.unit_price ?? orderItem.unit_price;
    const quantity = validatedData.quantity ?? orderItem.quantity;
    const discountAmount =
      validatedData.discount_amount ?? (orderItem.discount_amount || 0);
    const grandTotal = unitPrice * quantity - discountAmount;

    // Update the order item
    const updatedOrderItem = await OrderItemModel.findByIdAndUpdate(
      itemId,
      {
        ...(validatedData.quantity && { quantity: validatedData.quantity }),
        ...(validatedData.unit_price && {
          unit_price: validatedData.unit_price,
        }),
        ...(validatedData.discount_amount !== undefined && {
          discount_amount: validatedData.discount_amount,
        }),
        grand_total: grandTotal,
      },
      { new: true, runValidators: true }
    );

    // Recalculate order totals
    const allOrderItems = await OrderItemModel.find({
      order_id: orderItem.order_id,
    });
    const newSubtotal = allOrderItems.reduce(
      (sum, item) => sum + item.grand_total,
      0
    );

    // Update the main order
    const { OrderModel } = await import(
      "@/features/admin/orders/schema/orderSchema"
    );
    const order = await OrderModel.findById(orderItem.order_id);
    if (order) {
      const discountAmount = order.discount_amount || 0;
      const shippingCharge = order.shipping_charge || 0;
      const grandTotal = newSubtotal - discountAmount + shippingCharge;

      await OrderModel.findByIdAndUpdate(orderItem.order_id, {
        subtotal: newSubtotal,
        grand_total: grandTotal,
        due_amount: grandTotal - (order.paid_amount || 0),
      });
    }

    return NextResponse.json({
      status: true,
      message: "Order item updated successfully",
      data: updatedOrderItem,
    });
  } catch (error) {
    console.error("Error updating order item:", error);

    if (error instanceof z.ZodError) {
      const firstError = error.issues[0];
      return NextResponse.json(
        { status: false, message: firstError.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { status: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Remove order item
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; itemId: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(
        { status: false, message: "Unauthorized" },
        { status: 401 }
      );
    }
    const missing = await missingPermissions([PERMISSIONS.ORDER.DELETE_PRODUCT]);
    if (missing.length > 0) {
      return NextResponse.json(
        { status: false, message: permissionDeniedMessage(missing) },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const { itemId } = params;

    // Find the order item
    const orderItem = await OrderItemModel.findById(itemId);
    if (!orderItem) {
      return NextResponse.json(
        { status: false, message: "Order item not found" },
        { status: 404 }
      );
    }

    const orderId = orderItem.order_id;

    // Delete the order item
    await OrderItemModel.findByIdAndDelete(itemId);

    // Recalculate order totals
    const remainingOrderItems = await OrderItemModel.find({
      order_id: orderId,
    });
    const newSubtotal = remainingOrderItems.reduce(
      (sum, item) => sum + item.grand_total,
      0
    );

    // Update the main order
    const { OrderModel } = await import(
      "@/features/admin/orders/schema/orderSchema"
    );
    const order = await OrderModel.findById(orderId);
    if (order) {
      const discountAmount = order.discount_amount || 0;
      const shippingCharge = order.shipping_charge || 0;
      const grandTotal = newSubtotal - discountAmount + shippingCharge;

      await OrderModel.findByIdAndUpdate(orderId, {
        subtotal: newSubtotal,
        grand_total: grandTotal,
        due_amount: grandTotal - (order.paid_amount || 0),
      });
    }

    return NextResponse.json({
      status: true,
      message: "Order item deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting order item:", error);
    return NextResponse.json(
      { status: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
