/**
 * Auto Follow-up Creation API
 *
 * POST /api/admin/followups/auto-create
 * - Creates follow-ups for delivered/completed orders that don't have them yet
 * - Supports single order creation and bulk creation
 * - Useful for bulk operations, testing, and catching missed follow-ups
 *
 * GET /api/admin/followups/auto-create/verify
 * - Returns statistics about orders that need follow-ups
 * - Does NOT create follow-ups, only reports
 */

import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";
import { AuthenticationError, BadRequestError } from "@/lib/errors/custom-errors";
import {
  createFollowUpForDeliveredOrder,
  findOrdersWithoutFollowUps,
  verifyAndCreateMissingFollowUps,
} from "@/features/admin/followups/server/autoCreateFollowup";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";

/**
 * POST /api/admin/followups/auto-create
 *
 * Request body options:
 * 1. { orderId: string } - Create follow-up for a specific order
 * 2. { orderIds: string[] } - Create follow-ups for multiple orders (bulk)
 * 3. { verify: true } - Verify and create follow-ups for all missing orders
 *
 * @returns Result of the follow-up creation operation
 */
export async function POST(req: Request) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthenticationError("Unauthorized");
    }

    const body = await req.json();
    const { orderId, orderIds, verify } = body;

    await connectToDatabase();

    // Option 1: Create follow-up for a single order
    if (orderId) {
      console.log(`📥 Manual follow-up creation request for order: ${orderId}`);

      const result = await createFollowUpForDeliveredOrder(orderId);

      // 🔹 LOG MANUAL FOLLOW-UP CREATION ACTIVITY
      if (result.success) {
        await logUserActivity(req, {
          userId: session.user._id,
          role: session.user.role,
          actionType: "create",
          entityType: "FollowUp",
          entityId: result.followUp._id.toString(),
          description: `Manually triggered auto follow-up creation for order ${orderId}`,
          metadata: {
            orderId: orderId,
            followUpId: result.followUp._id.toString(),
            customerId: result.followUp.customer_id.toString(),
            assignedTo: result.followUp.assigned_to?.toString(),
            scheduleDate: result.followUp.schedule_date,
            manualTrigger: true,
          },
        });
      } else {
        await logUserActivity(req, {
          userId: session.user._id,
          role: session.user.role,
          actionType: "create",
          entityType: "FollowUp",
          entityId: orderId,
          description: `Failed manual follow-up creation for order ${orderId}: ${result.message}`,
          metadata: {
            orderId: orderId,
            error: result.error,
            message: result.message,
            failed: true,
          },
        });
      }

      return createSuccessResponse(result, 200, result.message);
    }

    // Option 2: Create follow-ups for multiple orders (bulk)
    if (orderIds && Array.isArray(orderIds)) {
      console.log(`📥 Bulk follow-up creation request for ${orderIds.length} orders`);

      const result = await verifyAndCreateMissingFollowUps();

      // 🔹 LOG BULK FOLLOW-UP CREATION ACTIVITY
      await logUserActivity(req, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "create",
        entityType: "FollowUp",
        entityId: "bulk",
        description: `Bulk follow-up creation: processed ${result.total} orders, ${result.successful} successful, ${result.failed} failed`,
        metadata: {
          total: result.total,
          successful: result.successful,
          failed: result.failed,
          message: result.message,
          bulkOperation: true,
        },
      });

      return createSuccessResponse(result, 200, result.message);
    }

    // Option 3: Verify and create follow-ups for all missing orders
    if (verify) {
      console.log(`📥 Verify and create missing follow-ups request`);

      const result = await verifyAndCreateMissingFollowUps();

      // 🔹 LOG VERIFY AND CREATE ACTIVITY
      await logUserActivity(req, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "create",
        entityType: "FollowUp",
        entityId: "verify",
        description: `Verify and create missing follow-ups: ${result.message}`,
        metadata: {
          total: result.total,
          successful: result.successful,
          failed: result.failed,
          message: result.message,
          verifyOperation: true,
        },
      });

      return createSuccessResponse(result, 200, result.message);
    }

    // No valid option provided
    throw new BadRequestError(
      "Invalid request. Provide orderId, orderIds array, or verify: true"
    );
  } catch (error) {
    console.error("Error in auto follow-up creation API:", error);
    return handleApiError(error);
  }
}

/**
 * GET /api/admin/followups/auto-create/verify
 *
 * Returns statistics about orders that need follow-ups
 * Does NOT create follow-ups, only reports
 *
 * Query parameters:
 * - limit: Maximum number of orders to return (default: 100)
 *
 * @returns Statistics about orders without follow-ups
 */
export async function GET(req: Request) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthenticationError("Unauthorized");
    }

    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "100", 10);

    await connectToDatabase();

    const ordersWithoutFollowUps = await findOrdersWithoutFollowUps(limit);

    // Build statistics
    const statistics = {
      total_orders_needing_followups: ordersWithoutFollowUps.length,
      orders: ordersWithoutFollowUps.map((order: any) => ({
        order_id: order._id.toString(),
        invoice_id: order.invoice_id,
        customer: {
          id: order.customer?._id?.toString(),
          name: order.customer?.name,
          phone: order.customer?.phone,
        },
        assigned_to: order.assigned_to?._id?.toString(),
        order_status: order.order_status,
        delivered_at: order.delivered_at,
        completed_at: order.completed_at,
        grand_total: order.grand_total,
      })),
      generated_at: new Date().toISOString(),
    };

    return createSuccessResponse(
      statistics,
      200,
      `Found ${ordersWithoutFollowUps.length} orders needing follow-ups`
    );
  } catch (error) {
    console.error("Error in auto follow-up verification API:", error);
    return handleApiError(error);
  }
}
