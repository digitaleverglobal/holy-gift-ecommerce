import type { NextRequest } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import {
  getOrderStatusSnapshot,
  getActsAsFromSnapshot,
} from "@/features/admin/generalSettings/orderStatus/lib/orderStatusRegistry";
import { courierUnlinkTargetsFromList } from "@/features/admin/generalSettings/orderStatus/lib/orderStatusShared";
import {
  updateOrderItemsStock,
  type StockUpdateResult,
} from "@/features/admin/orders/services/orderStockService";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";

const unlinkCourierSchema = z.object({
  orderIds: z.array(z.string()).min(1, "At least one order ID is required"),
  newStatus: z.string().min(1, "A destination status is required"),
  reason: z.string().trim().max(500, "Reason is too long").optional(),
});

interface SkippedOrder {
  orderId: string;
  invoiceId?: string;
  reason: string;
}

/**
 * Unlink Courier API Route
 *
 * Takes orders back OUT of the courier flow (e.g. the customer refused the
 * parcel): clears the courier/Steadfast fields, moves the order to a
 * pre-courier status, restores the stock that courier submission reduced and
 * appends — never overwrites — an entry to courier_unlink_history.
 *
 * Works for one order or many; only orders currently acting as in_courier are
 * processed, the rest are reported back as skipped.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Authentication required");
    }

    // Same gate as bulk courier submission — whoever may hand orders to a
    // courier may take them back out.
    const { hasPermission } = await checkUserPermission(
      session.user._id,
      PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION,
    );
    if (!hasPermission) {
      throw new AuthorizationError(
        "You do not have permission to unlink orders from a courier",
      );
    }

    await connectToDatabase();

    const body = await request.json();
    const { orderIds, newStatus, reason } = unlinkCourierSchema.parse(body);

    const validObjectIds = orderIds.filter((id) =>
      mongoose.Types.ObjectId.isValid(id),
    );
    const skipped: SkippedOrder[] = orderIds
      .filter((id) => !mongoose.Types.ObjectId.isValid(id))
      .map((id) => ({ orderId: id, reason: "Invalid order ID" }));

    if (validObjectIds.length === 0) {
      throw new BadRequestError("No valid order IDs were provided");
    }

    // ═══ REGISTRY-BACKED VALIDATION (plan §8) ═══
    // Eligibility and destinations both come from the same snapshot the UI
    // reads, so a custom status acting as in_courier / pending / confirmed
    // behaves exactly like its built-in counterpart.
    const statusSnapshot = await getOrderStatusSnapshot();
    const allowedTargets = courierUnlinkTargetsFromList(statusSnapshot.statuses);

    if (!allowedTargets.some((target) => target.slug === newStatus)) {
      throw new BadRequestError(
        `"${newStatus}" is not a valid status for an unlinked order. Allowed: ${allowedTargets
          .map((target) => target.slug)
          .join(", ")}`,
      );
    }

    const orders = await OrderModel.find({
      _id: { $in: validObjectIds },
    }).select(
      "_id order_status invoice_id courier courier_inv_id courier_status courier_submitted_at steadfast_consignment_id steadfast_tracking_code",
    );

    const foundIds = new Set(orders.map((order) => order._id.toString()));
    validObjectIds
      .filter((id) => !foundIds.has(id))
      .forEach((id) => skipped.push({ orderId: id, reason: "Order not found" }));

    const unlinkedAt = new Date();
    const adminId = new mongoose.Types.ObjectId(session.user._id);

    // Each eligible order gets its own atomic updateOne (single-document
    // updates are atomic in MongoDB), so status change + courier cleanup +
    // history entry can never land half-applied. The pre-state is part of the
    // filter, so an order whose status changed in the meantime is left alone.
    const bulkOps: any[] = [];
    const eligibleOrders: typeof orders = [];

    for (const order of orders) {
      const actsAs = getActsAsFromSnapshot(statusSnapshot, order.order_status);

      if (actsAs !== "in_courier") {
        skipped.push({
          orderId: order._id.toString(),
          invoiceId: order.invoice_id || undefined,
          reason: "No longer in courier",
        });
        continue;
      }

      eligibleOrders.push(order);
      bulkOps.push({
        updateOne: {
          filter: { _id: order._id, order_status: order.order_status },
          update: {
            $set: {
              order_status: newStatus,
              order_status_added_at: unlinkedAt,
              ...(newStatus === "confirmed" ? { confirmed_at: unlinkedAt } : {}),
              last_updated_by: adminId,
              last_updated_at: unlinkedAt,
              courier_unlinked: true,
              courier_unlinked_at: unlinkedAt,
              // Back to the schema default — "no specific courier"
              courier: "others",
            },
            $unset: {
              courier_inv_id: "",
              courier_status: "",
              courier_submitted_at: "",
              steadfast_consignment_id: "",
              steadfast_tracking_code: "",
              steadfast_tracking_link: "",
              steadfast_status: "",
              steadfast_sent_at: "",
              // Cleared so a later re-submission gets a fresh invoice id
              // instead of being rejected as a duplicate by the courier.
              steadfast_invoice_id: "",
              // Pathao: the consignment ID stays in the history entry via
              // previous_courier_inv_id.
              pathao_consignment_id: "",
              pathao_merchant_order_id: "",
              pathao_status: "",
              pathao_account_id: "",
              pathao_store_id: "",
              pathao_delivery_fee: "",
              pathao_collected_amount: "",
              pathao_payment_invoice_id: "",
              pathao_return_consignment_id: "",
              pathao_sent_at: "",
              pathao_last_event_at: "",
              pathao_send_started_at: "",
            },
            $push: {
              courier_unlink_history: {
                unlinked_at: unlinkedAt,
                unlinked_by: adminId,
                previous_status: order.order_status,
                new_status: newStatus,
                previous_courier: order.courier || null,
                previous_courier_inv_id: order.courier_inv_id || null,
                previous_consignment_id: order.steadfast_consignment_id || null,
                previous_tracking_code: order.steadfast_tracking_code || null,
                reason: reason || null,
              },
            },
          },
        },
      });
    }

    if (eligibleOrders.length === 0) {
      throw new BadRequestError(
        "None of the selected orders are currently in courier — nothing was unlinked",
      );
    }

    await OrderModel.bulkWrite(bulkOps, { ordered: false });

    // Confirm what actually landed. newStatus is never an in_courier(-like)
    // status, so matching on it identifies exactly the orders this request
    // moved — anything missing failed and is reported, never marked unlinked.
    const eligibleIds = eligibleOrders.map((order) => order._id);
    const updatedOrders = await OrderModel.find({
      _id: { $in: eligibleIds },
      order_status: newStatus,
      courier_unlinked: true,
    }).select("_id invoice_id");

    const updatedIds = new Set(
      updatedOrders.map((order) => order._id.toString()),
    );

    eligibleOrders
      .filter((order) => !updatedIds.has(order._id.toString()))
      .forEach((order) =>
        skipped.push({
          orderId: order._id.toString(),
          invoiceId: order.invoice_id || undefined,
          reason: "Update failed — order was left unchanged",
        }),
      );

    // Courier submission reduced stock; unlinking gives it back (combo-aware,
    // same helper the Steadfast submission uses).
    const stockResults: StockUpdateResult[] = [];
    for (const order of updatedOrders) {
      const orderId = order._id.toString();
      try {
        const results = await updateOrderItemsStock(
          request,
          session,
          orderId,
          "restore",
          "Order unlinked from courier - restoring stock",
        );
        stockResults.push(...results);
      } catch (stockError) {
        console.error(
          `Failed to restore stock for unlinked order ${orderId}:`,
          stockError,
        );
        stockResults.push({
          operation: "restore" as const,
          reason: "Order unlinked from courier - restoring stock",
          error:
            stockError instanceof Error ? stockError.message : "Unknown error",
        });
      }
    }

    // Activity log per unlinked order
    for (const order of eligibleOrders) {
      const orderId = order._id.toString();
      if (!updatedIds.has(orderId)) continue;

      await logUserActivity(request, {
        userId: session.user._id,
        role: session.user.role,
        actionType: "update",
        entityType: "Order",
        entityId: orderId,
        description: `Unlinked order from courier (${
          order.courier || "unknown"
        }) and moved it from ${order.order_status} to ${newStatus}${
          reason ? ` — reason: ${reason}` : ""
        }`,
        metadata: {
          orderId,
          invoiceId: order.invoice_id || null,
          oldStatus: order.order_status,
          newStatus,
          previousCourier: order.courier || null,
          previousCourierInvId: order.courier_inv_id || null,
          previousConsignmentId: order.steadfast_consignment_id || null,
          previousTrackingCode: order.steadfast_tracking_code || null,
          reason: reason || null,
          stockRestored: true,
          bulkUnlink: orderIds.length > 1,
        },
      });
    }

    const unlinkedCount = updatedOrders.length;
    const message = `Successfully unlinked ${unlinkedCount} order(s) from courier and moved them to ${newStatus}${
      skipped.length > 0
        ? `. ${skipped.length} order(s) were skipped — some selected orders are no longer in courier`
        : ""
    }`;

    return createSuccessResponse(
      {
        unlinkedCount,
        requestedCount: orderIds.length,
        newStatus,
        unlinkedOrderIds: Array.from(updatedIds),
        skipped: skipped.length > 0 ? skipped : undefined,
        stockRestoration:
          stockResults.length > 0
            ? {
                total: stockResults.length,
                successful: stockResults.filter((r) => !r.error).length,
                failed: stockResults.filter((r) => r.error).length,
                details: stockResults,
              }
            : undefined,
      },
      StatusCodes.OK,
      message,
    );
  } catch (error) {
    console.error("Unlink Courier API Error:", error);
    return handleApiError(error);
  }
}
