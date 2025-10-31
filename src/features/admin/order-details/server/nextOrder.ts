"use server";

import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import mongoose from "mongoose";

/**
 * Fetch the next order ID based on admin permissions
 * - If admin is superadmin: Return next order (by creation date)
 * - If admin has ORDER_ALL permission: Return next order (by creation date)
 * - Otherwise: Return next assigned order (by creation date)
 */
export const fetchNextOrderId = async (currentOrderId: string) => {
  try {
    await connectToDatabase();

    // Get current session
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      throw new Error("Unauthorized: Please log in to continue");
    }

    const currentUser = session.user as any;

    // Check user permission
    const permissionCheck = await checkUserPermission(
      currentUser._id,
      PERMISSIONS.ORDER.ALL
    );

    // Get current order to find the createdAt timestamp for comparison
    const currentOrder = await OrderModel.findById(currentOrderId).lean();

    if (!currentOrder) {
      throw new Error("Current order not found");
    }

    // Build query based on permissions
    let query: any = {
      createdAt: { $lt: currentOrder.createdAt }, // Find orders created BEFORE current order (older orders)
    };

    // If user is not superadmin and doesn't have ORDER_ALL permission,
    // restrict to only orders assigned to them
    if (!permissionCheck.isSuperAdmin && !permissionCheck.hasPermission) {
      query.assigned_to = new mongoose.Types.ObjectId(currentUser._id);
    }

    // Find the next order (sorted by createdAt descending to get the next older one)
    const nextOrder = await OrderModel.findOne(query)
      .sort({ createdAt: -1 }) // Descending order to get the next older order
      .select("_id invoice_id")
      .lean();

    if (!nextOrder) {
      // Check if there are any orders at all for this admin
      const firstOrderQuery: any = {};

      if (!permissionCheck.isSuperAdmin && !permissionCheck.hasPermission) {
        firstOrderQuery.assigned_to = new mongoose.Types.ObjectId(
          currentUser._id
        );
      }

      const firstOrder = await OrderModel.findOne(firstOrderQuery)
        .sort({ createdAt: -1 }) // Get the latest order (most recent)
        .select("_id invoice_id")
        .lean();

      if (!firstOrder) {
        // No orders exist for this admin
        const noOrdersMessage =
          !permissionCheck.isSuperAdmin && !permissionCheck.hasPermission
            ? "You have no assigned orders to navigate."
            : "No orders found in the system.";

        return {
          success: false,
          nextOrderId: null,
          invoiceId: null,
          message: noOrdersMessage,
        };
      }

      // This is the oldest order, inform the user
      return {
        success: false,
        nextOrderId: null,
        invoiceId: null,
        message:
          "You have reached the oldest order. No more orders to display.",
      };
    }

    return {
      success: true,
      nextOrderId: nextOrder._id.toString(),
      invoiceId: nextOrder.invoice_id || null,
      isWrapped: false,
    };
  } catch (error) {
    console.error("Error fetching next order:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to fetch next order",
      nextOrderId: null,
      invoiceId: null,
    };
  }
};

/**
 * Fetch the previous order ID based on admin permissions
 * - If admin is superadmin: Return previous order (by creation date)
 * - If admin has ORDER_ALL permission: Return previous order (by creation date)
 * - Otherwise: Return previous assigned order (by creation date)
 */
export const fetchPreviousOrderId = async (currentOrderId: string) => {
  try {
    await connectToDatabase();

    // Get current session
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      throw new Error("Unauthorized: Please log in to continue");
    }

    const currentUser = session.user as any;

    // Check user permission
    const permissionCheck = await checkUserPermission(
      currentUser._id,
      PERMISSIONS.ORDER.ALL
    );

    // Get current order to find the createdAt timestamp for comparison
    const currentOrder = await OrderModel.findById(currentOrderId).lean();

    if (!currentOrder) {
      throw new Error("Current order not found");
    }

    // Build query based on permissions
    let query: any = {
      createdAt: { $gt: currentOrder.createdAt }, // Find orders created AFTER current order (newer orders)
    };

    // If user is not superadmin and doesn't have ORDER_ALL permission,
    // restrict to only orders assigned to them
    if (!permissionCheck.isSuperAdmin && !permissionCheck.hasPermission) {
      query.assigned_to = new mongoose.Types.ObjectId(currentUser._id);
    }

    // Find the previous order (sorted by createdAt ascending to get the next newer one)
    const previousOrder = await OrderModel.findOne(query)
      .sort({ createdAt: 1 }) // Ascending order to get the next newer order
      .select("_id invoice_id")
      .lean();

    if (!previousOrder) {
      // Check if there are any orders at all for this admin
      const lastOrderQuery: any = {};

      if (!permissionCheck.isSuperAdmin && !permissionCheck.hasPermission) {
        lastOrderQuery.assigned_to = new mongoose.Types.ObjectId(
          currentUser._id
        );
      }

      const lastOrder = await OrderModel.findOne(lastOrderQuery)
        .sort({ createdAt: 1 }) // Get the oldest order
        .select("_id invoice_id")
        .lean();

      if (!lastOrder) {
        // No orders exist for this admin
        const noOrdersMessage =
          !permissionCheck.isSuperAdmin && !permissionCheck.hasPermission
            ? "You have no assigned orders to navigate."
            : "No orders found in the system.";

        return {
          success: false,
          previousOrderId: null,
          invoiceId: null,
          message: noOrdersMessage,
        };
      }

      // This is the newest order, inform the user
      return {
        success: false,
        previousOrderId: null,
        invoiceId: null,
        message:
          "You have reached the newest order. This is the most recent order available.",
      };
    }

    return {
      success: true,
      previousOrderId: previousOrder._id.toString(),
      invoiceId: previousOrder.invoice_id || null,
      isWrapped: false,
    };
  } catch (error) {
    console.error("Error fetching previous order:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to fetch previous order",
      previousOrderId: null,
      invoiceId: null,
    };
  }
};
