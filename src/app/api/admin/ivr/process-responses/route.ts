import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { StatusCodes } from "http-status-codes";
import { IVRCallModel } from "@/features/admin/ivr/schema/ivrCall.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/database/models";
import { sendSMS } from "@/features/admin/sms/utils/smsService";
import { formatPhoneNumber } from "@/features/admin/sms/utils/phoneNumberUtils";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getEffectiveTransitions } from "@/features/admin/generalSettings/orderStatus/lib/orderStatusRegistry";
import type { IVRProcessResponsesResponse } from "@/features/admin/ivr/types/ivr.types";

/**
 * POST /api/admin/ivr/process-responses
 * Process IVR call responses and update order statuses
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();

    // Find all IVR calls that have digit_pressed but not yet processed
    const pendingCalls = await IVRCallModel.find({
      processed: false,
      digit_pressed: { $exists: true, $ne: "" },
    })
      .populate<{ customer: any }>("customer")
      .lean()
      .exec();

    if (pendingCalls.length === 0) {
      return createSuccessResponse({
        success: true,
        processed: 0,
        confirmed: 0,
        cancelled: 0,
        skipped: 0,
        errors: 0,
        details: [],
      });
    }

    let confirmed = 0;
    let cancelled = 0;
    let skipped = 0;
    let errors = 0;
    const details: IVRProcessResponsesResponse["details"] = [];

    // Group calls by digit pressed for batch processing
    const callsByDigit = new Map<string, any[]>();
    for (const call of pendingCalls) {
      const callData = call as any;
      const digit = callData.digit_pressed || "unknown";
      if (!callsByDigit.has(digit)) {
        callsByDigit.set(digit, []);
      }
      callsByDigit.get(digit)!.push(callData);
    }

    // Process "1" - Confirm orders
    const confirmCalls = callsByDigit.get("1") || [];
    if (confirmCalls.length > 0) {
      const confirmedOrderIds = [];
      const skippedOrderIds: string[] = [];

      for (const call of confirmCalls) {
        try {
          // Fetch order to check current status
          const order = await OrderModel.findById(call.order_id).lean();
          if (!order) {
            skipped++;
            details.push({
              order_id: call.order_id,
              action: "confirm",
              success: false,
              error: "Order not found",
            });
            continue;
          }

          // Check if status transition is valid
          const currentStatus = order.order_status;
          const allowedStatuses = await getEffectiveTransitions(currentStatus);

          if (allowedStatuses.includes("confirmed")) {
            confirmedOrderIds.push(call.order_id);
          } else {
            skippedOrderIds.push(call.order_id);
            details.push({
              order_id: call.order_id,
              action: "confirm",
              success: false,
              error: `Invalid status transition: ${currentStatus} -> confirmed`,
            });
            skipped++;

            // Mark as processed even if skipped
            await IVRCallModel.findByIdAndUpdate(call._id, {
              $set: { processed: true },
            });
          }
        } catch (error: any) {
          errors++;
          details.push({
            order_id: call.order_id,
            action: "confirm",
            success: false,
            error: error.message,
          });
        }
      }

      // Update confirmed orders
      if (confirmedOrderIds.length > 0) {
        // Fetch orders with customer details for SMS
        const ordersWithCustomers = await OrderModel.find({
          _id: { $in: confirmedOrderIds },
        }).populate({ path: "customer", model: CustomerModel });

        // Update order statuses
        await OrderModel.updateMany(
          { _id: { $in: confirmedOrderIds } },
          {
            order_status: "confirmed",
            order_status_added_at: new Date(),
            confirmed_at: new Date(),
          },
        );

        // Send SMS and log for each confirmed order
        for (const order of ordersWithCustomers) {
          try {
            if (order.customer && typeof order.customer === "object") {
              const customer = order.customer as any;
              if (customer.phone && customer.name) {
                const formattedPhone = formatPhoneNumber(customer.phone);

                // Send confirmation SMS
                await sendSMS({
                  templateKey: "order_confirmed",
                  phoneNumber: formattedPhone,
                  variables: {
                    customer_name: customer.name,
                    invoice_id: order.invoice_id || order._id.toString(),
                    invoice_due:
                      order.grand_total?.toFixed(2).toString() || "0.00",
                  },
                });

                // Log activity
                await logUserActivity(request, {
                  userId: session.user._id,
                  role: session.user.role,
                  actionType: "update",
                  entityType: "Order",
                  entityId: order._id.toString(),
                  description: `Order confirmed via IVR call (customer pressed 1). Previous status: ${order.order_status}`,
                  metadata: {
                    digit_pressed: "1",
                    previous_status: order.order_status,
                    new_status: "confirmed",
                  },
                });
              }
            }
          } catch (smsError: any) {
            console.error(
              `Error sending SMS for order ${order._id}:`,
              smsError,
            );
          }

          // Mark IVR call as processed
          const relatedCalls = await IVRCallModel.find({
            order_id: order._id,
            digit_pressed: "1",
            processed: false,
          });
          for (const relatedCall of relatedCalls) {
            await IVRCallModel.findByIdAndUpdate(relatedCall._id, {
              $set: {
                processed: true,
                order_status_after: "confirmed",
              },
            });
          }
        }

        confirmed += confirmedOrderIds.length;
      }

      // Update skipped records
      for (const orderId of skippedOrderIds) {
        const relatedCalls = await IVRCallModel.find({
          order_id: orderId,
          digit_pressed: "1",
          processed: false,
        });
        for (const relatedCall of relatedCalls) {
          await IVRCallModel.findByIdAndUpdate(relatedCall._id, {
            $set: { processed: true },
          });
        }
      }
    }

    // Process "0" - Cancel orders
    const cancelCalls = callsByDigit.get("0") || [];
    if (cancelCalls.length > 0) {
      const cancelledOrderIds = [];
      const skippedOrderIds: string[] = [];

      for (const call of cancelCalls) {
        try {
          const order = await OrderModel.findById(call.order_id).lean();
          if (!order) {
            skipped++;
            details.push({
              order_id: call.order_id,
              action: "cancel",
              success: false,
              error: "Order not found",
            });
            continue;
          }

          const currentStatus = order.order_status;
          const allowedStatuses = await getEffectiveTransitions(currentStatus);

          if (allowedStatuses.includes("cancelled")) {
            cancelledOrderIds.push(call.order_id);
          } else {
            skippedOrderIds.push(call.order_id);
            details.push({
              order_id: call.order_id,
              action: "cancel",
              success: false,
              error: `Invalid status transition: ${currentStatus} -> cancelled`,
            });
            skipped++;

            // Mark as processed even if skipped
            await IVRCallModel.findByIdAndUpdate(call._id, {
              $set: { processed: true },
            });
          }
        } catch (error: any) {
          errors++;
          details.push({
            order_id: call.order_id,
            action: "cancel",
            success: false,
            error: error.message,
          });
        }
      }

      // Update cancelled orders
      if (cancelledOrderIds.length > 0) {
        const ordersWithCustomers = await OrderModel.find({
          _id: { $in: cancelledOrderIds },
        }).populate({ path: "customer", model: CustomerModel });

        await OrderModel.updateMany(
          { _id: { $in: cancelledOrderIds } },
          {
            order_status: "cancelled",
            order_status_added_at: new Date(),
          },
        );

        for (const order of ordersWithCustomers) {
          try {
            if (order.customer && typeof order.customer === "object") {
              const customer = order.customer as any;
              if (customer.phone) {
                const formattedPhone = formatPhoneNumber(customer.phone);

                await sendSMS({
                  templateKey: "order_cancelled",
                  phoneNumber: formattedPhone,
                  variables: {
                    customer_name: customer.name || "",
                    invoice_id: order.invoice_id || order._id.toString(),
                    total_amount:
                      order.grand_total?.toFixed(2).toString() || "0.00",
                  },
                });

                await logUserActivity(request, {
                  userId: session.user._id,
                  role: session.user.role,
                  actionType: "update",
                  entityType: "Order",
                  entityId: order._id.toString(),
                  description: `Order cancelled via IVR call (customer pressed 0). Previous status: ${order.order_status}`,
                  metadata: {
                    digit_pressed: "0",
                    previous_status: order.order_status,
                    new_status: "cancelled",
                  },
                });
              }
            }
          } catch (smsError: any) {
            console.error(
              `Error sending SMS for order ${order._id}:`,
              smsError,
            );
          }

          const relatedCalls = await IVRCallModel.find({
            order_id: order._id,
            digit_pressed: "0",
            processed: false,
          });
          for (const relatedCall of relatedCalls) {
            await IVRCallModel.findByIdAndUpdate(relatedCall._id, {
              $set: {
                processed: true,
                order_status_after: "cancelled",
              },
            });
          }
        }

        cancelled += cancelledOrderIds.length;
      }

      for (const orderId of skippedOrderIds) {
        const relatedCalls = await IVRCallModel.find({
          order_id: orderId,
          digit_pressed: "0",
          processed: false,
        });
        for (const relatedCall of relatedCalls) {
          await IVRCallModel.findByIdAndUpdate(relatedCall._id, {
            $set: { processed: true },
          });
        }
      }
    }

    // Mark other digit presses as processed (no action)
    const otherDigits = ["1", "0", "unknown"].filter(
      (d) => !callsByDigit.has(d),
    );
    for (const digit of otherDigits) {
      const calls = callsByDigit.get(digit) || [];
      for (const call of calls) {
        await IVRCallModel.findByIdAndUpdate(call._id, {
          $set: { processed: true },
        });
        skipped++;
      }
    }

    const processed = confirmed + cancelled;

    return createSuccessResponse({
      success: true,
      message: `Processed ${processed} IVR responses: ${confirmed} confirmed, ${cancelled} cancelled`,
      processed,
      confirmed,
      cancelled,
      skipped,
      errors,
      details,
    });
  } catch (error) {
    console.error("Error processing IVR responses:", error);
    return handleApiError(error);
  }
}
