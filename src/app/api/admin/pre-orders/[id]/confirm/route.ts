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
import {
  PreOrderModel,
  PreOrderItemModel,
} from "@/features/admin/preOrder/schema/preOrderSchema";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";

// POST - Confirm pre-order (convert to regular order)
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    const { id } = await params;

    // Find pre-order with items
    const preOrder = await PreOrderModel.findById(id).populate({
      path: "customer",
      model: CustomerModel,
    });

    if (!preOrder) {
      throw new NotFoundError("Pre-order not found");
    }

    // Check if already confirmed
    // if (preOrder.order_status === "confirmed") {
    //   throw new BadRequestError("Pre-order has already been confirmed");
    // }

    // Get pre-order items
    const preOrderItems = await PreOrderItemModel.find({
      order_id: preOrder._id,
    });

    if (preOrderItems.length === 0) {
      throw new BadRequestError("Pre-order has no items to confirm");
    }

    // Create new regular order based on pre-order
    const newOrder = new OrderModel({
      customer: preOrder.customer._id,
      shipping_address: preOrder.shipping_address,
      district: preOrder.district,
      order_type: "dashboard", // Changed from pre_order to regular order
      pre_order_id: preOrder._id, // Reference to original pre-order
      order_source: preOrder.order_source,
      order_tag: preOrder.order_tag,
      customer_tag: preOrder.customer_tag,
      order_status: "confirmed",
      confirmed_at: new Date(),
      payment_method: preOrder.payment_method,
      payment_status: preOrder.payment_status,
      order_note: preOrder.order_note,
      staff_note: preOrder.staff_note,
      packaging_note: preOrder.packaging_note,
      customer_note: preOrder.customer_note,
      reference_no: preOrder.reference_no + "-CONFIRMED",
      invoice_id: preOrder.invoice_id
        ? preOrder.invoice_id.replace("PRE-", "ORD-")
        : "ORD-UNKNOWN",
      assigned_to: preOrder.assigned_to,
      assign_by: session.user.id,
      assigned_at: new Date(),
      shipping_charge: preOrder.shipping_charge,
      subtotal: preOrder.subtotal,
      discount_type: preOrder.discount_type,
      discount_amount: preOrder.discount_amount,
      grand_total: preOrder.grand_total,
      advance_payment: preOrder.advance_payment,
      due_amount: preOrder.due_amount,
      paid_amount: preOrder.paid_amount,
      courier_charge_to_me: preOrder.courier_charge_to_me,
      coupon_id: preOrder.coupon_id,
      coupon_amount: preOrder.coupon_amount,
      created_by: session.user.id,
    });

    await newOrder.save();

    // Create order items for the new order
    const newOrderItems = preOrderItems.map((item) => ({
      order_id: newOrder._id,
      product_variant_id: item.product_variant_id,
      quantity: item.quantity,
      unit_price: item.unit_price,
      subtotal: item.subtotal,
      discount_type: item.discount_type,
      discount_amount: item.discount_amount,
      grand_total: item.grand_total,
    }));

    await OrderItemModel.insertMany(newOrderItems);

    // Update pre-order status (keep it for record keeping, but mark as confirmed)
    await PreOrderModel.findByIdAndUpdate(preOrder._id, {
      order_status: "confirmed",
      followup_status: "closed",
      followup_notes: `Confirmed and converted to order ${
        newOrder.invoice_id
      } on ${new Date().toLocaleDateString()}`,
    });

    // Optional: If you want to completely remove pre-order after confirmation, uncomment the lines below
    // await PreOrderItemModel.deleteMany({ order_id: preOrder._id });
    // await PreOrderModel.findByIdAndDelete(preOrder._id);

    // Update customer total order count
    await CustomerModel.findByIdAndUpdate(preOrder.customer._id, {
      $inc: { total_order: 1 },
    });

    // Log activity
    // await logUserActivity(request, {
    //   userId: session.user.id,
    //   role: session.user.role || "admin",
    //   actionType: "create",
    //   entityType: "order",
    //   entityId: newOrder._id.toString(),
    //   description: `Confirmed pre-order ${preOrder.invoice_id} and created order ${newOrder.invoice_id}`,
    //   ipAddress: "",
    //   userAgent: "",
    // });

    return createSuccessResponse(
      {
        order: {
          _id: newOrder._id,
          invoice_id: newOrder.invoice_id,
          order_status: newOrder.order_status,
        },
        message:
          "Pre-order confirmed and converted to regular order successfully",
      },
      StatusCodes.CREATED,
      "Pre-order confirmed successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
