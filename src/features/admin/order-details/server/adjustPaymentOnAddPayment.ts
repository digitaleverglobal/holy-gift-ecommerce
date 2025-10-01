"use server";

import { connectToDatabase } from "@/database/db";
import { AdminModel, OrderModel, OrderPaymentModel } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthenticationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { IOrderPayment } from "../types/order-details";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { headers } from "next/headers";
// NOTE: For server actions returning to client components, avoid returning NextResponse.
// Importing createSuccessResponse/handleApiError removed to ensure plain object return.

export const adjustPaymentOnAddPayment = async (
  orderId: string,
  newPaymentAmount: number,
  paymentMethod: string,
  note?: string
) => {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      // throw new AuthenticationError("Unauthorized");
      return {
        success: false,
        error: "Unauthorized",
      } as const;
    }
    await connectToDatabase();
    const order = await OrderModel.findById(orderId);
    if (!order) {
      // throw new NotFoundError("Order not found");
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
      const headerList = await headers();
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
      // throw new BadRequestError("Payment exceeds due amount");
      return {
        success: false,
        error: "Payment exceeds due amount",
      } as const;
    }
    // Calculate the new total paid amount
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
    // return createSuccessResponse(JSON.parse(JSON.stringify(payments)));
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
