/**
 * Auto Follow-up Creation Service
 *
 * Automatically creates follow-ups when orders are delivered or completed.
 * Follow-ups are assigned to the employee who confirmed the order (order.assigned_to).
 * Schedule date is set to delivery date + 3 days by default.
 *
 * Business Rules:
 * 1. Triggers when order status changes to "delivered" or "completed"
 * 2. Assigns follow-up to order.assigned_to (the confirming employee)
 * 3. Sets schedule_date to delivered_at + 3 days
 * 4. Links order items to follow-up
 * 5. Skips if follow-up already exists for this order
 */

import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import { FollowUpModel } from "../schema/followUpSchema";
import { createHash } from "crypto";
import { Types } from "mongoose";

// Configuration
const FOLLOW_UP_DAYS_AFTER_DELIVERY = 3; // Default days after delivery for follow-up

function stableFollowUpId(key: string): Types.ObjectId {
  return new Types.ObjectId(
    createHash("sha256").update(key).digest("hex").slice(0, 24),
  );
}

/**
 * Check if an order already has a follow-up created
 * @param orderId - The order ID to check
 * @returns true if follow-up exists, false otherwise
 */
async function hasExistingFollowUp(orderId: string): Promise<boolean> {
  try {
    const existingFollowUp = await FollowUpModel.findOne({
      order_id: orderId,
      is_birthday_followup: { $ne: true }, // Exclude birthday follow-ups
    });
    return !!existingFollowUp;
  } catch (error) {
    console.error(
      `Error checking existing follow-up for order ${orderId}:`,
      error,
    );
    return false;
  }
}

/**
 * Create a follow-up for a delivered order
 *
 * @param orderId - The order ID to create follow-up for
 * @param deliveredAt - The delivery timestamp (defaults to now if not provided)
 * @param daysAfterDelivery - Days after delivery for follow-up (defaults to 3)
 * @returns Result object with success status and follow-up data
 */
export async function createFollowUpForDeliveredOrder(
  orderId: string,
  deliveredAt?: Date,
  daysAfterDelivery: number = FOLLOW_UP_DAYS_AFTER_DELIVERY,
): Promise<{
  success: boolean;
  followUp?: any;
  error?: string;
  message?: string;
}> {
  try {
    console.log(`🔄 Auto follow-up creation initiated for order: ${orderId}`);

    // 1. Fetch the order with customer and items
    const order = await OrderModel.findById(orderId)
      .populate("customer")
      .populate("assigned_to")
      .lean();

    if (!order) {
      return {
        success: false,
        error: "Order not found",
        message: `Order ${orderId} not found`,
      };
    }

    // 2. Validate order has required data
    if (!order.customer) {
      return {
        success: false,
        error: "Order has no customer",
        message: "Cannot create follow-up: order has no associated customer",
      };
    }

    // Note: assigned_to is now optional - follow-ups can be created without assignment

    // 3. Get order items
    const orderItems = await OrderItemModel.find({ order_id: orderId }).lean();
    if (orderItems.length === 0) {
      return {
        success: false,
        error: "No order items found",
        message: `No order items found for order ${orderId}`,
      };
    }

    // 5. Calculate schedule date (delivery date + configured days)
    const orderEventDate =
      (order as any).delivered_at || (order as any).completed_at;
    const deliveryTimestamp = deliveredAt
      ? new Date(deliveredAt)
      : orderEventDate
        ? new Date(orderEventDate)
        : new Date();
    const scheduleDate = new Date(deliveryTimestamp);
    scheduleDate.setDate(scheduleDate.getDate() + daysAfterDelivery);

    // 6. Extract customer data
    const customer = order.customer as any;
    const customerPhone = customer.phone || (order as any).phone || "";
    const customerId = customer._id;

    // 7. Create the follow-up
    const followUpData: any = {
      _id: stableFollowUpId(`delivery:${orderId}`),
      customer_id: customerId,
      phone: customerPhone,
      schedule_date: scheduleDate,
      delivered_at: deliveryTimestamp,
      status: "listed" as const,

      // Order reference
      order_id: orderId,

      // Link order items
      order_items: orderItems.map((item) => item._id),

      // Set as non-birthday follow-up (regular delivery follow-up)
      is_birthday_followup: false,

      // SMS status
      sms_status: "pending" as const,
    };

    // Only add assignment fields if assigned_to exists
    if (order.assigned_to) {
      followUpData.assigned_to = order.assigned_to;
      followUpData.assigned_at = new Date();
    }

    // Atomic upsert: status webhooks can be delivered more than once and multiple
    // app replicas may process the same transition at the same time.
    const writeResult = await FollowUpModel.updateOne(
      { order_id: orderId, is_birthday_followup: false },
      { $setOnInsert: followUpData },
      { upsert: true },
    );
    const followUp = await FollowUpModel.findOne({
      order_id: orderId,
      is_birthday_followup: false,
    });

    if (!writeResult.upsertedCount) {
      return {
        success: false,
        followUp,
        error: "Follow-up already exists",
        message: `Follow-up already exists for order ${orderId}. Skipping duplicate creation.`,
      };
    }

    console.log(`✅ Auto follow-up created successfully:`, {
      followUpId: followUp._id,
      orderId: orderId,
      customerId: customerId,
      assignedTo: order.assigned_to,
      scheduleDate: scheduleDate,
    });

    return {
      success: true,
      followUp,
      message: `Follow-up created successfully for order ${orderId}`,
    };
  } catch (error) {
    console.error(
      `❌ Error creating auto follow-up for order ${orderId}:`,
      error,
    );
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
      message: `Failed to create follow-up for order ${orderId}`,
    };
  }
}

/**
 * Batch create follow-ups for multiple delivered orders
 * Useful for bulk operations or data migration
 *
 * @param orderIds - Array of order IDs to create follow-ups for
 * @returns Summary of batch operation
 */
export async function batchCreateFollowUpsForOrders(
  orderIds: string[],
): Promise<{
  total: number;
  successful: number;
  failed: number;
  results: Array<{ orderId: string; success: boolean; message?: string }>;
}> {
  const results = [];
  let successful = 0;
  let failed = 0;

  for (const orderId of orderIds) {
    const result = await createFollowUpForDeliveredOrder(orderId);
    results.push({
      orderId,
      success: result.success,
      message: result.message,
    });

    if (result.success) {
      successful++;
    } else {
      failed++;
    }
  }

  return {
    total: orderIds.length,
    successful,
    failed,
    results,
  };
}

/**
 * Find all delivered/completed orders that don't have follow-ups yet
 * Useful for bulk operations and catching missed auto-followups
 *
 * @param limit - Maximum number of orders to return (default: 100)
 * @returns Array of orders that need follow-ups
 */
export async function findOrdersWithoutFollowUps(
  limit: number = 100,
): Promise<any[]> {
  try {
    // Lookup first, then limit. Limiting before filtering could permanently hide
    // missing old orders behind the first N orders that already had follow-ups.
    return await OrderModel.aggregate([
      { $match: { order_status: { $in: ["delivered", "completed"] } } },
      {
        $lookup: {
          from: FollowUpModel.collection.name,
          let: { orderId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$order_id", "$$orderId"] },
                is_birthday_followup: { $ne: true },
              },
            },
            { $limit: 1 },
          ],
          as: "existingFollowUp",
        },
      },
      { $match: { existingFollowUp: { $size: 0 } } },
      { $sort: { delivered_at: 1, completed_at: 1, _id: 1 } },
      { $limit: limit },
      { $project: { existingFollowUp: 0 } },
    ]);
  } catch (error) {
    console.error("Error finding orders without follow-ups:", error);
    return [];
  }
}

/**
 * Verify and create follow-ups for all orders that should have them
 * This is a safety function to catch any missed auto-followups
 *
 * @returns Summary of operation
 */
export async function verifyAndCreateMissingFollowUps(): Promise<{
  total: number;
  successful: number;
  failed: number;
  message: string;
}> {
  try {
    const ordersNeedingFollowUps = await findOrdersWithoutFollowUps(500);

    if (ordersNeedingFollowUps.length === 0) {
      return {
        total: 0,
        successful: 0,
        failed: 0,
        message: "All delivered orders have follow-ups",
      };
    }

    const orderIds = ordersNeedingFollowUps.map((order) =>
      order._id.toString(),
    );
    const result = await batchCreateFollowUpsForOrders(orderIds);

    return {
      total: result.total,
      successful: result.successful,
      failed: result.failed,
      message: `Processed ${result.total} orders: ${result.successful} successful, ${result.failed} failed`,
    };
  } catch (error) {
    console.error("Error in verifyAndCreateMissingFollowUps:", error);
    return {
      total: 0,
      successful: 0,
      failed: 0,
      message: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
    };
  }
}

/**
 * Configuration helper to set the default days after delivery for follow-up
 * @param days - Number of days (default: 3)
 */
export function setDefaultFollowUpDays(days: number): void {
  // This would typically be stored in environment variables or a settings collection
  process.env.FOLLOW_UP_DAYS_AFTER_DELIVERY = days.toString();
}

/**
 * Get the current configured days after delivery
 */
export function getDefaultFollowUpDays(): number {
  return parseInt(process.env.FOLLOW_UP_DAYS_AFTER_DELIVERY || "3", 10);
}
