"use server";

import { connectToDatabase } from "@/database/db";
import { AdminModel, OrderModel, OrderPaymentModel } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthenticationError } from "@/lib/errors/custom-errors";
import { IOrderPayment } from "../types/order-details";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { headers } from "next/headers";
import { hasPermission } from "@/lib/permissions/server";
import {
  PERMISSIONS,
  type PermissionCode,
} from "@/features/admin/permission/lib/constants";

type PaymentActionResult =
  | { success: true; data: null; message: string }
  | { success: false; error: string };

/** Session + per-action permission check shared by add / update / delete. */
async function authorizePaymentAction(
  permission: PermissionCode,
  denied: string,
) {
  const session = await getServerAuthSession();
  if (!session?.user) {
    return { error: "Unauthorized" } as const;
  }
  if (!(await hasPermission(permission))) {
    return { error: denied } as const;
  }
  return { session } as const;
}

/**
 * Sets paid_amount and derives due_amount / payment_status from it, so the
 * three fields can never disagree with each other.
 */
function applyPaidAmount(order: any, newPaid: number) {
  const grandTotal = order.grand_total || 0;
  const paid = Math.max(0, Number(newPaid.toFixed(2)));
  order.paid_amount = paid;
  order.due_amount = Number(Math.max(0, grandTotal - paid).toFixed(2));
  order.payment_status =
    paid <= 0 ? "unpaid" : paid >= grandTotal ? "paid" : "partial";
}

/** Activity logging must never turn an already-saved payment into a failure. */
async function safeLogActivity(
  headerList: Headers,
  data: Parameters<typeof logUserActivity>[1],
) {
  try {
    await logUserActivity({ headers: headerList }, data);
  } catch (error) {
    console.error("Failed to log payment activity:", error);
  }
}

function isValidAmount(amount: number) {
  return Number.isFinite(amount) && amount > 0;
}

export const adjustPaymentOnAddPayment = async (
  orderId: string,
  newPaymentAmount: number,
  paymentMethod: string,
  note?: string,
): Promise<PaymentActionResult> => {
  try {
    const headerList = await headers();
    const auth = await authorizePaymentAction(
      PERMISSIONS.ORDER.ADD_PAYMENT,
      "You do not have permission to add payments",
    );
    if ("error" in auth) return { success: false, error: auth.error! };
    const { session } = auth;

    if (!isValidAmount(newPaymentAmount)) {
      return { success: false, error: "Payment amount must be greater than 0" };
    }

    await connectToDatabase();
    const order = await OrderModel.findById(orderId);
    if (!order) {
      return { success: false, error: "Order not found" };
    }

    const oldPaid = order.paid_amount || 0;
    const oldDue = order.due_amount || 0;
    if (newPaymentAmount > oldDue) {
      return { success: false, error: "Payment exceeds due amount" };
    }

    applyPaidAmount(order, oldPaid + newPaymentAmount);
    await order.save();
    const payment = await OrderPaymentModel.create({
      order_id: orderId,
      amount: newPaymentAmount,
      payment_method: paymentMethod,
      note: note || "",
      created_by: session.user._id,
    });

    await safeLogActivity(headerList, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "create",
      entityType: "Order",
      entityId: orderId,
      description: `Added payment of amount ${newPaymentAmount} via ${paymentMethod}`,
      metadata: {
        orderId,
        paymentId: payment._id.toString(),
        paymentAmount: newPaymentAmount,
        paymentMethod,
        oldPaidAmount: oldPaid,
        newPaidAmount: order.paid_amount,
        oldDueAmount: oldDue,
        newDueAmount: order.due_amount,
        paymentStatus: order.payment_status,
      },
    });

    return { success: true, data: null, message: "Payment added successfully" };
  } catch (error) {
    console.error("Error adjusting payment:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to add payment",
    };
  }
};

export const updatePayment = async (
  paymentId: string,
  orderId: string,
  newPaymentAmount: number,
  paymentMethod: string,
  note?: string,
): Promise<PaymentActionResult> => {
  try {
    const headerList = await headers();
    const auth = await authorizePaymentAction(
      PERMISSIONS.ORDER.PAYMENT_EDIT,
      "You do not have permission to edit payments",
    );
    if ("error" in auth) return { success: false, error: auth.error! };
    const { session } = auth;

    if (!isValidAmount(newPaymentAmount)) {
      return { success: false, error: "Payment amount must be greater than 0" };
    }

    await connectToDatabase();

    const payment = await OrderPaymentModel.findById(paymentId);
    if (!payment || payment.order_id?.toString() !== orderId) {
      return { success: false, error: "Payment not found" };
    }

    const order = await OrderModel.findById(orderId);
    if (!order) {
      return { success: false, error: "Order not found" };
    }

    const oldAmount = payment.amount;
    const amountDifference = newPaymentAmount - oldAmount;
    const oldPaid = order.paid_amount || 0;
    const oldDue = order.due_amount || 0;

    if (amountDifference > oldDue) {
      return {
        success: false,
        error: "Payment adjustment exceeds due amount",
      };
    }

    applyPaidAmount(order, oldPaid + amountDifference);
    await order.save();

    payment.amount = newPaymentAmount;
    payment.payment_method = paymentMethod;
    payment.note = note || "";
    await payment.save();

    await safeLogActivity(headerList, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "update",
      entityType: "Order",
      entityId: orderId,
      description: `Updated payment from ${oldAmount} to ${newPaymentAmount} via ${paymentMethod}`,
      metadata: {
        orderId,
        paymentId,
        oldAmount,
        newAmount: newPaymentAmount,
        paymentMethod,
        amountDifference,
        oldPaidAmount: oldPaid,
        newPaidAmount: order.paid_amount,
        oldDueAmount: oldDue,
        newDueAmount: order.due_amount,
        paymentStatus: order.payment_status,
      },
    });

    return {
      success: true,
      data: null,
      message: "Payment updated successfully",
    };
  } catch (error) {
    console.error("Error updating payment:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to update payment",
    };
  }
};

export const deletePayment = async (
  paymentId: string,
  orderId: string,
): Promise<PaymentActionResult> => {
  try {
    const headerList = await headers();
    const auth = await authorizePaymentAction(
      PERMISSIONS.ORDER.PAYMENT_DELETE,
      "You do not have permission to delete payments",
    );
    if ("error" in auth) return { success: false, error: auth.error! };
    const { session } = auth;

    await connectToDatabase();

    const payment = await OrderPaymentModel.findById(paymentId);
    if (!payment || payment.order_id?.toString() !== orderId) {
      return { success: false, error: "Payment not found" };
    }

    const order = await OrderModel.findById(orderId);
    if (!order) {
      return { success: false, error: "Order not found" };
    }

    const paymentAmount = payment.amount;
    const paymentMethodDeleted = payment.payment_method;
    const oldPaid = order.paid_amount || 0;
    const oldDue = order.due_amount || 0;

    // Reverse the payment. Clamped at 0 so a record whose amount was never
    // added to paid_amount (legacy create-order bug) can still be removed.
    applyPaidAmount(order, oldPaid - paymentAmount);
    await order.save();

    await OrderPaymentModel.findByIdAndDelete(paymentId);

    await safeLogActivity(headerList, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "delete",
      entityType: "Order",
      entityId: orderId,
      description: `Deleted payment of amount ${paymentAmount} via ${paymentMethodDeleted}`,
      metadata: {
        orderId,
        paymentId,
        deletedAmount: paymentAmount,
        paymentMethod: paymentMethodDeleted,
        oldPaidAmount: oldPaid,
        newPaidAmount: order.paid_amount,
        oldDueAmount: oldDue,
        newDueAmount: order.due_amount,
        paymentStatus: order.payment_status,
      },
    });

    return {
      success: true,
      data: null,
      message: "Payment deleted successfully",
    };
  } catch (error) {
    console.error("Error deleting payment:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to delete payment",
    };
  }
};

export const getAllPaymentsByOrderId = async (
  orderId: string,
): Promise<{ success: boolean; data: IOrderPayment[]; message?: string }> => {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthenticationError("Unauthorized");
    }
    await connectToDatabase();
    const payments = await OrderPaymentModel.find({
      order_id: orderId,
    }).populate({
      path: "created_by",
      model: AdminModel,
      select: "_id name",
    });
    return {
      success: true,
      data: JSON.parse(JSON.stringify(payments)),
      message: "Payments fetched successfully",
    };
  } catch (error) {
    console.error("Error fetching payments:", error);
    return {
      success: false,
      data: [],
      message: (error as any)?.message || "Failed to fetch payments",
    };
  }
};
