"use server";

import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";

/**
 * Create a mock request-like object for server actions
 * Since server actions don't have access to Request object,
 * we create a minimal headers object that logUserActivity can accept
 */
function createMockRequestForLogging() {
  const mockHeaders = new Map([
    ["user-agent", "server-action"],
    ["x-forwarded-for", "server-action"],
  ]);

  return {
    headers: {
      get: (key: string) => mockHeaders.get(key) || null,
    },
  };
}

/**
 * Handle bulk marking of orders as damaged
 * Updates order status to "damaged" and logs activity
 * Note: Stock is NOT restored for damaged items as they cannot be resold
 *
 * @param orderIds - Array of order IDs to mark as damaged
 * @returns Update result with number of modified orders
 */
export const handleDamagedOrder = async (orderIds: string[]) => {
  const session = await getServerAuthSession();
  if (!session || !session.user) {
    throw new AuthorizationError("Unauthorized");
  }

  await connectToDatabase();

  // Fetch orders before update to get old status
  const orders = await OrderModel.find({ invoice_id: { $in: orderIds } });

  if (orders.length === 0) {
    throw new Error("No orders found with the provided IDs");
  }

  // Create mock request for logging
  const mockReq = createMockRequestForLogging();

  // Process each order individually for proper logging
  const results = [];

  for (const order of orders) {
    try {
      const oldStatus = order.order_status;

      // Update order status
      order.order_status = "damaged";
      // Note: Using generic metadata field for damaged processing info
      // If you want to add dedicated fields, update the Order schema first
      await order.save();

      // 🔹 MAIN ORDER STATUS UPDATE ACTIVITY LOG
      await logUserActivity(mockReq, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "Order",
        entityId: order._id.toString(),
        description: `Bulk updated order status from ${oldStatus} to damaged (Stock NOT restored - items damaged)`,
        metadata: {
          orderId: order._id.toString(),
          invoiceId: order.invoice_id,
          newStatus: "damaged",
          oldStatus: oldStatus,
          stockRestored: false,
          reason: "Items damaged - not suitable for resale",
          bulkOperation: true,
          totalOrdersInBatch: orderIds.length,
          processedBy: session.user._id,
          processedAt: new Date().toISOString(),
        },
      });

      results.push({
        orderId: order._id.toString(),
        success: true,
      });
    } catch (error) {
      console.error(`Error processing damaged order ${order._id}:`, error);

      // 🔹 LOG ERROR
      await logUserActivity(mockReq, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "Order",
        entityId: order._id.toString(),
        description: `Failed to mark order ${order.invoice_id} as damaged`,
        metadata: {
          orderId: order._id.toString(),
          invoiceId: order.invoice_id,
          error: error instanceof Error ? error.message : "Unknown error",
          bulkOperation: true,
        },
      });

      results.push({
        orderId: order._id.toString(),
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      });
    }
  }

  const successCount = results.filter((r) => r.success).length;
  console.log(results);
  return {
    modifiedCount: successCount,
    totalProcessed: results.length,
    results,
  };
};
