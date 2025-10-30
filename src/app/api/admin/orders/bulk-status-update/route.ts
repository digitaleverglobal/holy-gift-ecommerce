import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { StatusCodes } from "http-status-codes";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { STATUS_TRANSITIONS } from "@/features/admin/order-management/orders/utils/constant";
import { z } from "zod";

// Validation schema for bulk status update
const bulkStatusUpdateSchema = z.object({
  orderIds: z.array(z.string()).min(1, "At least one order ID is required"),
  newStatus: z.string().min(1, "New status is required"),
});

/**
 * Bulk Status Update API Route
 *
 * Updates the status of multiple orders based on status transition rules
 */
export async function POST(request: NextRequest) {
  try {
    // Authentication check
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Authentication required");
    }

    // Database connection
    await connectToDatabase();

    // Parse and validate request body
    const body = await request.json();
    const { orderIds, newStatus } = bulkStatusUpdateSchema.parse(body);

    // Fetch the orders to validate current statuses
    const orders = await OrderModel.find({
      _id: { $in: orderIds },
    }).select("order_status _id");

    if (orders.length === 0) {
      throw new BadRequestError("No orders found with the provided IDs");
    }

    // Validate status transitions for each order
    const invalidTransitions: string[] = [];
    const validOrderIds: string[] = [];

    orders.forEach((order) => {
      const currentStatus = order.order_status;
      const allowedStatuses = STATUS_TRANSITIONS[currentStatus] || [];

      if (allowedStatuses.includes(newStatus)) {
        validOrderIds.push(order._id.toString());
      } else {
        invalidTransitions.push(
          `Order ${order._id}: ${currentStatus} -> ${newStatus}`
        );
      }
    });

    // If no valid transitions, return error
    if (validOrderIds.length === 0) {
      throw new BadRequestError(
        `No valid status transitions found. Invalid transitions: ${invalidTransitions.join(
          ", "
        )}`
      );
    }

    // Update valid orders
    const updateResult = await OrderModel.updateMany(
      { _id: { $in: validOrderIds } },
      {
        order_status: newStatus,
        order_status_added_at: new Date(),
      }
    );

    // Log activity for each updated order (optional - add if you have activity logging)
    // You can add activity logging here if needed

    // Prepare response
    const response = {
      success: true,
      message: `Successfully updated ${updateResult.modifiedCount} order(s)`,
      data: {
        updatedCount: updateResult.modifiedCount,
        requestedCount: orderIds.length,
        newStatus: newStatus,
        invalidTransitions:
          invalidTransitions.length > 0 ? invalidTransitions : undefined,
      },
    };

    return createSuccessResponse(response, StatusCodes.OK);
  } catch (error) {
    console.error("Bulk Status Update API Error:", error);
    return handleApiError(error);
  }
}
