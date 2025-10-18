"use server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import mongoose from "mongoose";
import {
  IDistrictOrderCount,
  IEmployeeOrderCount,
  ICourierStatusCount,
} from "../types";
import { allCourierStatus } from "../utils/constant";

export const getOrderSourcesCount = async () => {
  await connectToDatabase();

  // Get all order sources
  const orderSources = await OrderSourceModel.find({
    is_active: { $ne: false },
  })
    .lean()
    .exec();

  // Convert _id to string for each source and clean up the data
  const cleanedOrderSources = orderSources.map((source) => {
    const cleanedSource = { ...source };

    // Ensure _id is a string
    if (cleanedSource._id) {
      cleanedSource._id = cleanedSource._id.toString();
    }

    // Remove any MongoDB-specific fields that might cause serialization issues
    // delete cleanedSource.__v;

    return cleanedSource;
  });

  // Get order counts for each source
  const sourceIds = cleanedOrderSources.map((source) => source._id);

  const orderCounts = await OrderModel.aggregate([
    {
      $match: {
        order_source: {
          $in: sourceIds.map((id) => new mongoose.Types.ObjectId(id)),
        },
        // order_status: { $ne: "cancelled" }, // Optional filter
      },
    },
    {
      $group: {
        _id: "$order_source",
        count: { $sum: 1 },
      },
    },
  ]).exec();

  // Create map of source ID to count (ensure _id is string)
  const countMap = new Map();
  orderCounts.forEach((item) => {
    countMap.set(item._id.toString(), item.count);
  });

  // Add count to each order source
  const result = cleanedOrderSources.map((source) => ({
    id: source._id, // Use 'id' instead of '_id' for better frontend compatibility
    name: source.name,
    description: source.description,
    is_active: source.is_active,
    is_default: source.is_default,
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
    count: countMap.get(source._id) || 0,
  }));

  return result;
};

export const getEmployeeOrderCount = async (): Promise<
  IEmployeeOrderCount[]
> => {
  await connectToDatabase();

  try {
    // Option 1: Using Aggregation Pipeline (Recommended)
    const employeeOrderCounts = await OrderModel.aggregate([
      {
        $match: {
          assigned_to: { $exists: true, $ne: null }, // Only count orders with assigned employee
        },
      },
      {
        $group: {
          _id: "$assigned_to",
          orderCount: { $sum: 1 },
          assignedAt: { $max: "$assigned_at" }, // Get latest assignment date
        },
      },
      {
        $lookup: {
          from: "admins", // MongoDB collection name for admins
          localField: "_id",
          foreignField: "_id",
          as: "employee",
        },
      },
      {
        $unwind: {
          path: "$employee",
          preserveNullAndEmptyArrays: true, // Include even if employee not found
        },
      },
      {
        $project: {
          _id: 0,
          employeeId: "$_id",
          employeeName: {
            $ifNull: ["$employee.name", "Unknown Employee"],
          },
          employeeEmail: {
            $ifNull: ["$employee.email", "N/A"],
          },
          employeeImage: "$employee.image",
          orderCount: 1,
          assignedAt: 1,
        },
      },
      {
        $sort: { orderCount: -1 }, // Sort by highest order count first
      },
    ]);

    return JSON.parse(JSON.stringify(employeeOrderCounts));
  } catch (error) {
    console.error("Error fetching employee order counts:", error);
    throw new Error("Failed to fetch employee order counts");
  }
};

export const getOrdersByLocation = async (): Promise<IDistrictOrderCount[]> => {
  await connectToDatabase();

  try {
    const districtOrderCounts = await OrderModel.aggregate([
      {
        $match: {
          district: { $exists: true, $ne: null }, // Only count orders with district
        },
      },
      {
        $group: {
          _id: "$district",
          orderCount: { $sum: 1 },
          totalRevenue: { $sum: "$grand_total" },
          averageOrderValue: { $avg: "$grand_total" },
        },
      },
      {
        $project: {
          _id: 0,
          district: "$_id",
          orderCount: 1,
          totalRevenue: 1,
          averageOrderValue: { $round: ["$averageOrderValue", 2] },
        },
      },
      {
        $sort: { orderCount: -1 }, // Sort by highest order count first
      },
    ]);

    return JSON.parse(JSON.stringify(districtOrderCounts));
  } catch (error) {
    console.error("Error fetching district order counts:", error);
    throw new Error("Failed to fetch district order counts");
  }
};

export const getOrderStatusCount = async (
  fromDate?: string,
  toDate?: string
): Promise<ICourierStatusCount[]> => {
  await connectToDatabase();

  try {
    // Build date filter
    const dateFilter: any = {};
    if (fromDate && toDate) {
      dateFilter.createdAt = {
        $gte: new Date(fromDate),
        $lte: new Date(toDate),
      };
    }

    const orderStatusCounts = await OrderModel.aggregate([
      {
        $match: {
          courier_status: { $exists: true, $ne: null },
          ...dateFilter,
        },
      },
      {
        $group: {
          _id: "$courier_status",
          orderCount: { $sum: 1 },
          totalValue: { $sum: "$grand_total" },
          averageOrderValue: { $avg: "$grand_total" },
        },
      },
      {
        $project: {
          _id: 0,
          status: "$_id",
          orderCount: 1,
          totalValue: { $round: ["$totalValue", 2] },
          averageOrderValue: { $round: ["$averageOrderValue", 2] },
        },
      },
      {
        $sort: { orderCount: -1 },
      },
    ]);

    // Map status codes to labels and include all courier statuses
    const statusMap = new Map(allCourierStatus.map((s) => [s.value, s.label]));
    const countsMap = new Map(
      orderStatusCounts.map((item) => [item.status, item])
    );

    const result: ICourierStatusCount[] = allCourierStatus.map((status) => {
      const data = countsMap.get(status.value);
      return {
        status: status.value,
        statusLabel: status.label,
        orderCount: data?.orderCount || 0,
        totalValue: data?.totalValue || 0,
        averageOrderValue: data?.averageOrderValue || 0,
      };
    });

    // Filter out statuses with 0 orders and sort by count
    return result
      .filter((item) => item.orderCount > 0)
      .sort((a, b) => b.orderCount - a.orderCount);
  } catch (error) {
    console.error("Error fetching order status counts:", error);
    throw new Error("Failed to fetch order status counts");
  }
};

export const getOrderPreviousStatusCount = async (
  targetStatus: string,
  fromDate?: string,
  toDate?: string
): Promise<ICourierStatusCount[]> => {
  await connectToDatabase();

  try {
    // Define the order statuses in lifecycle order
    const statusOrder = [
      "pending",
      "processing",
      "confirmed",
      "in_courier",
      "delivered",
      "completed",
      "hold",
      "pending_return",
      "returned",
      "partially_returned",
      "cancelled",
      "damaged",
      "hand_delivery",
      "hand_delivery_completed",
      "in_complete",
      "other",
    ];

    // Get the index of the target status
    const targetIndex = statusOrder.indexOf(targetStatus);

    // If target status not found, return empty array
    if (targetIndex === -1) {
      return [];
    }

    // Get all statuses before the target status
    const previousStatuses = statusOrder.slice(0, targetIndex);

    // If no previous statuses, return empty array
    if (previousStatuses.length === 0) {
      return [];
    }

    // Build date filter
    const dateFilter: any = {};
    if (fromDate && toDate) {
      dateFilter.createdAt = {
        $gte: new Date(fromDate),
        $lte: new Date(toDate),
      };
    }

    const orderStatusCounts = await OrderModel.aggregate([
      {
        $match: {
          order_status: { $in: previousStatuses },
          ...dateFilter,
        },
      },
      {
        $group: {
          _id: "$order_status",
          orderCount: { $sum: 1 },
          totalValue: { $sum: "$grand_total" },
          averageOrderValue: { $avg: "$grand_total" },
        },
      },
      {
        $project: {
          _id: 0,
          status: "$_id",
          orderCount: 1,
          totalValue: { $round: ["$totalValue", 2] },
          averageOrderValue: { $round: ["$averageOrderValue", 2] },
        },
      },
      {
        $sort: { orderCount: -1 },
      },
    ]);

    // Create status labels map
    const statusLabels = {
      pending: "Pending",
      processing: "Processing",
      delivered: "Delivered",
      completed: "Completed",
      in_courier: "In Courier",
      cancelled: "Cancelled",
      returned: "Returned",
      partially_returned: "Partially Returned",
      confirmed: "Confirmed",
      hold: "Hold",
      pending_return: "Pending Return",
      damaged: "Damaged",
      hand_delivery: "Hand Delivery",
      hand_delivery_completed: "Hand Delivery Completed",
      other: "Other",
      in_complete: "Incomplete",
    };

    // Map the results to include labels
    const countsMap = new Map(
      orderStatusCounts.map((item) => [item.status, item])
    );

    const result: ICourierStatusCount[] = previousStatuses.map((status) => {
      const data = countsMap.get(status);
      return {
        status: status,
        statusLabel:
          statusLabels[status as keyof typeof statusLabels] || status,
        orderCount: data?.orderCount || 0,
        totalValue: data?.totalValue || 0,
        averageOrderValue: data?.averageOrderValue || 0,
      };
    });

    // Filter out statuses with 0 orders and sort by status order (maintain lifecycle order)
    return result
      .filter((item) => item.orderCount > 0)
      .sort((a, b) => {
        const aIndex = statusOrder.indexOf(a.status);
        const bIndex = statusOrder.indexOf(b.status);
        return aIndex - bIndex; // Sort by lifecycle order, not count
      });
  } catch (error) {
    console.error("Error fetching previous status counts:", error);
    throw new Error("Failed to fetch previous status counts");
  }
};
