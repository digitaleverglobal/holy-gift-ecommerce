"use server";

import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import mongoose from "mongoose";
import { resolveOrderAccessScope } from "@/features/admin/order-management/orders/server/orderFilterPipeline";

/** Orders in statuses this admin may not see (ORDER_VIEW_STATUS_*) are skipped. */
async function visibleStatusCondition(currentUser: any) {
  const { statusVisibility } = await resolveOrderAccessScope(currentUser);
  return statusVisibility ? { order_status: statusVisibility } : {};
}

/**
 * Fetch the next order ID based on user role
 * - If user is superadmin: Return next order from all orders (by creation date)
 * - Otherwise: Return next order from assigned orders only (by creation date)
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

    // Check if user is super admin or master admin
    const isSuperAdmin = currentUser.role === "superadmin" || currentUser.role === "masteradmin";

    // Get current order to find the createdAt timestamp for comparison
    const currentOrder = await OrderModel.findById(currentOrderId).lean();

    if (!currentOrder) {
      throw new Error("Current order not found");
    }

    const statusCondition = await visibleStatusCondition(currentUser);

    // Build query - super admins can navigate all orders, regular users only their assigned orders
    const query: any = {
      ...statusCondition,
      createdAt: { $lt: currentOrder.createdAt }, // Find orders created BEFORE current order (older orders)
    };

    // If not super admin, restrict to assigned orders
    if (!isSuperAdmin) {
      query.assigned_to = new mongoose.Types.ObjectId(currentUser._id);
    }

    // Find the next order (sorted by createdAt descending to get the next older one)
    const nextOrder = await OrderModel.findOne(query)
      .sort({ createdAt: -1 }) // Descending order to get the next older order
      .select("_id invoice_id")
      .lean();

    if (!nextOrder) {
      // Check if there are any orders at all
      const firstOrderQuery: any = { ...statusCondition };

      // If not super admin, restrict to assigned orders
      if (!isSuperAdmin) {
        firstOrderQuery.assigned_to = new mongoose.Types.ObjectId(
          currentUser._id
        );
      }

      const firstOrder = await OrderModel.findOne(firstOrderQuery)
        .sort({ createdAt: -1 }) // Get the latest order (most recent)
        .select("_id invoice_id")
        .lean();

      if (!firstOrder) {
        // No orders exist
        const message = isSuperAdmin
          ? "No orders found in the system."
          : "You have no assigned orders to navigate.";

        return {
          success: false,
          nextOrderId: null,
          invoiceId: null,
          message,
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
 * Fetch the previous order ID based on user role
 * - If user is superadmin: Return previous order from all orders (by creation date)
 * - Otherwise: Return previous order from assigned orders only (by creation date)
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

    // Check if user is super admin or master admin
    const isSuperAdmin = currentUser.role === "superadmin" || currentUser.role === "masteradmin";

    // Get current order to find the createdAt timestamp for comparison
    const currentOrder = await OrderModel.findById(currentOrderId).lean();

    if (!currentOrder) {
      throw new Error("Current order not found");
    }

    const statusCondition = await visibleStatusCondition(currentUser);

    // Build query - super admins can navigate all orders, regular users only their assigned orders
    const query: any = {
      ...statusCondition,
      createdAt: { $gt: currentOrder.createdAt }, // Find orders created AFTER current order (newer orders)
    };

    // If not super admin, restrict to assigned orders
    if (!isSuperAdmin) {
      query.assigned_to = new mongoose.Types.ObjectId(currentUser._id);
    }

    // Find the previous order (sorted by createdAt ascending to get the next newer one)
    const previousOrder = await OrderModel.findOne(query)
      .sort({ createdAt: 1 }) // Ascending order to get the next newer order
      .select("_id invoice_id")
      .lean();

    if (!previousOrder) {
      // Check if there are any orders at all
      const lastOrderQuery: any = { ...statusCondition };

      // If not super admin, restrict to assigned orders
      if (!isSuperAdmin) {
        lastOrderQuery.assigned_to = new mongoose.Types.ObjectId(
          currentUser._id
        );
      }

      const lastOrder = await OrderModel.findOne(lastOrderQuery)
        .sort({ createdAt: 1 }) // Get the oldest order
        .select("_id invoice_id")
        .lean();

      if (!lastOrder) {
        // No orders exist
        const message = isSuperAdmin
          ? "No orders found in the system."
          : "You have no assigned orders to navigate.";

        return {
          success: false,
          previousOrderId: null,
          invoiceId: null,
          message,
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
