"use server";

import { connectToDatabase } from "@/database/db";
import { AdminModel, OrderModel, OrderPaymentModel } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthenticationError } from "@/lib/errors/custom-errors";
import { IOrderPayment } from "../types/order-details";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { headers } from "next/headers";

export const adjustPaymentOnAddPayment = async (
  orderId: string,
  newPaymentAmount: number,
  paymentMethod: string,
  note?: string
) => {
  try {
    const headerList = await headers();
    const session = await getServerAuthSession();
    if (!session?.user) {
      return {
        success: false,
        error: "Unauthorized",
      } as const;
    }
    await connectToDatabase();
    const order = await OrderModel.findById(orderId);
    if (!order) {
      return {
        success: false,
        error: "Order not found",
      } as const;
    }
    if (order.due_amount! >= newPaymentAmount) {
      order.paid_amount! += newPaymentAmount;
      order.due_amount! -= newPaymentAmount;
      await order.save();
      await OrderPaymentModel.create({
        order_id: orderId,
        amount: newPaymentAmount,
        payment_method: paymentMethod,
        note: note || "",
        created_by: session.user._id,
      });

      const req = { headers: headerList };
      await logUserActivity(req, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "create",
        entityType: "Order",
        entityId: orderId, // Using order ID as the main entity reference
        description: `Added payment of amount ${newPaymentAmount} via ${paymentMethod}`,
        metadata: {
          orderId,
          paymentAmount: newPaymentAmount,
          paymentMethod,
        },
      });
    } else {
      return {
        success: false,
        error: "Payment exceeds due amount",
      } as const;
    }
    // Here you can add any additional logic if needed, such as updating the order in the database
    return {
      success: true,
      data: null,
      message: "Payment adjusted successfully",
    } as const;
    // Return the updated paid amount
  } catch (error) {
    console.error("Error adjusting payment:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to adjust payment",
    } as const;
  }
};

export const updatePayment = async (
  paymentId: string,
  orderId: string,
  newPaymentAmount: number,
  paymentMethod: string,
  note?: string
) => {
  try {
    const headerList = await headers();
    const session = await getServerAuthSession();
    if (!session?.user) {
      return {
        success: false,
        error: "Unauthorized",
      } as const;
    }
    await connectToDatabase();

    const payment = await OrderPaymentModel.findById(paymentId);
    if (!payment) {
      return {
        success: false,
        error: "Payment not found",
      } as const;
    }

    const order = await OrderModel.findById(orderId);
    if (!order) {
      return {
        success: false,
        error: "Order not found",
      } as const;
    }

    const oldAmount = payment.amount;
    const amountDifference = newPaymentAmount - oldAmount;

    // Check if the new payment amount is valid
    if (order.due_amount! < amountDifference) {
      return {
        success: false,
        error: "Payment adjustment exceeds due amount",
      } as const;
    }

    // Update order amounts
    order.paid_amount! += amountDifference;
    order.due_amount! -= amountDifference;
    await order.save();

    // Update payment
    payment.amount = newPaymentAmount;
    payment.payment_method = paymentMethod;
    payment.note = note || "";
    await payment.save();

    const req = { headers: headerList };
    await logUserActivity(req, {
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
      },
    });

    return {
      success: true,
      data: null,
      message: "Payment updated successfully",
    } as const;
  } catch (error) {
    console.error("Error updating payment:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to update payment",
    } as const;
  }
};

export const deletePayment = async (paymentId: string, orderId: string) => {
  try {
    const headerList = await headers();
    const session = await getServerAuthSession();
    if (!session?.user) {
      return {
        success: false,
        error: "Unauthorized",
      } as const;
    }
    await connectToDatabase();

    const payment = await OrderPaymentModel.findById(paymentId);
    if (!payment) {
      return {
        success: false,
        error: "Payment not found",
      } as const;
    }

    const order = await OrderModel.findById(orderId);
    if (!order) {
      return {
        success: false,
        error: "Order not found",
      } as const;
    }

    const paymentAmount = payment.amount;
    const paymentMethodDeleted = payment.payment_method;

    // Adjust order amounts - reverse the payment
    order.paid_amount! -= paymentAmount;
    order.due_amount! += paymentAmount;
    await order.save();

    // Delete payment
    await OrderPaymentModel.findByIdAndDelete(paymentId);

    const req = { headers: headerList };
    await logUserActivity(req, {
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
      },
    });

    return {
      success: true,
      data: null,
      message: "Payment deleted successfully",
    } as const;
  } catch (error) {
    console.error("Error deleting payment:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to delete payment",
    } as const;
  }
};

export const getAllPaymentsByOrderId = async (
  orderId: string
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
    // return handleApiError(error);
    return {
      success: false,
      data: [],
      message: (error as any)?.message || "Failed to fetch payments",
    };
  }
};
