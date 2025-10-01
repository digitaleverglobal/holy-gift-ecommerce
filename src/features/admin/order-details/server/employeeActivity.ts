"use server";

import { connectToDatabase } from "@/database/db";
import { AdminModel, OrderModel } from "@/database/models";
import { ActivityLogModel } from "../../activityLog/schema/activityLogSchema";

export const getEmployeeActivityByOrderId = async (orderId: string) => {
  try {
    await connectToDatabase();
    const order = await OrderModel.findById(orderId);
    if (!order) {
      return {
        success: false,
        error: "Order not found",
      } as const;
    }
    const employeeActivity = await ActivityLogModel.find({ entity_id: orderId })
      .populate({
        path: "user_id",
        model: AdminModel,
        select: "_id name",
      })
      .sort({ created_at: -1 })
      .lean();
    return {
      success: true,
      data: JSON.parse(JSON.stringify(employeeActivity)),
    } as const;
  } catch (error) {
    console.error("Error fetching employee activity:", error);
    return {
      success: false,
      error: "Internal server error",
    } as const;
  }
};
