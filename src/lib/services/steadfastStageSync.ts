/**
 * Order-stage sync for Steadfast. It moves an order when the courier has a
 * confirmed final outcome but our order is still active (missed webhook).
 *
 * This moves money: a delivered order is completed and its COD due is
 * recorded as paid. So:
 * - It only touches orders that are still in_courier or pending_return, the
 *   same states the webhook rules allow to move (planSteadfastTransition).
 * - Each update is guarded on the order status and the courier status we read,
 *   so a webhook that lands first wins and this run skips the order.
 * - Dry run is the default. Nothing is written until dry_run is explicitly false.
 * - Fulfillment is off for manual runs (it pushes to Shopify/WooCommerce) and
 *   on only for the automatic recent-orders mode.
 */

import { randomUUID } from "node:crypto";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { TrackingHistoryModel } from "@/features/admin/orders/schema/trackingHistorySchema";
import { requestExternalOrderFulfillment } from "@/integrations/fulfillment/requestFulfillment";
import { isSteadfastFinal, planSteadfastTransition } from "@/lib/delivery/steadfastStatus";
import { acquireRunLock, releaseRunLock } from "@/lib/services/steadfastStatusSync";

// Confirmed outcomes only. Approval-pending and in-flight statuses never move money.
export const STEADFAST_FINAL_STATUSES = [
  "delivered",
  "partial_delivered",
  "partial_returned",
  "cancelled",
  "returned",
  "rejected",
  "damaged",
] as const;

const ACTIVE_ORDER_STATUSES = ["in_courier", "pending_return"];

export const STAGE_DEFAULT_BATCH = 100;
export const STAGE_MAX_BATCH = 5000;

export interface StageOptions {
  batchSize: number;
  dryRun: boolean;
  /** Request outbound fulfillment for completed orders (Shopify/WooCommerce). */
  fulfillment: boolean;
  /** Only orders booked within this many days (for the automatic mode). */
  sentWithinDays?: number;
}

export interface StagePlanItem {
  orderId: string;
  invoiceId: string;
  steadfastStatus: string;
  from: string;
  to: string;
  completes: boolean;
  codDue: number;
}

export interface StageData {
  mode: "dry_run" | "apply";
  total_matching: number;
  in_batch: number;
  planned: number;
  applied: number;
  skipped: number;
  completes: number;
  cod_to_complete: number;
  by_transition: Record<string, number>;
  skip_reasons: Record<string, number>;
  sample: StagePlanItem[];
}

export type StageOutcome =
  | { kind: "locked" }
  | { kind: "done"; message: string; data: StageData };

function bump(map: Record<string, number>, key: string) {
  map[key] = (map[key] ?? 0) + 1;
}

export async function runSteadfastStageSync(
  options: StageOptions,
): Promise<StageOutcome> {
  await connectToDatabase();

  // Shares the status sync's lock, so the two never write the same orders at once
  const token = randomUUID();
  if (!(await acquireRunLock(token))) return { kind: "locked" };

  try {
    return await runStage(options);
  } finally {
    await releaseRunLock(token).catch((error) =>
      console.error("[steadfast-stage] lock release failed:", error),
    );
  }
}

async function runStage(options: StageOptions): Promise<StageOutcome> {
  const { batchSize, dryRun, fulfillment, sentWithinDays } = options;

  const filter: Record<string, unknown> = {
    steadfast_consignment_id: { $ne: null },
    steadfast_status: { $in: [...STEADFAST_FINAL_STATUSES] },
    order_status: { $in: ACTIVE_ORDER_STATUSES },
    // pending_return + cancelled is already where the planner puts it, so
    // there is nothing to do. Leaving these in the query let them fill every
    // batch (oldest _id first) and block the orders that do need a move.
    $nor: [{ order_status: "pending_return", steadfast_status: "cancelled" }],
  };
  if (sentWithinDays && sentWithinDays > 0) {
    filter.steadfast_sent_at = {
      $gte: new Date(Date.now() - sentWithinDays * 86_400_000),
    };
  }

  const total = await OrderModel.countDocuments(filter);
  const orders = await OrderModel.find(filter)
    .sort({ _id: 1 })
    .limit(batchSize)
    .lean();

  const data: StageData = {
    mode: dryRun ? "dry_run" : "apply",
    total_matching: total,
    in_batch: orders.length,
    planned: 0,
    applied: 0,
    skipped: 0,
    completes: 0,
    cod_to_complete: 0,
    by_transition: {},
    skip_reasons: {},
    sample: [],
  };

  for (const order of orders as any[]) {
    const raw = String(order.steadfast_status || "");
    const from = String(order.order_status || "");
    const plan = planSteadfastTransition(raw, from);

    if (!plan.orderStatus) {
      data.skipped += 1;
      bump(data.skip_reasons, plan.reason ?? "no transition");
      continue;
    }

    const completes = plan.complete === true;
    const due = Number(order.due_amount ?? 0);
    const codDue = completes ? Math.max(0, due) : 0;
    const item: StagePlanItem = {
      orderId: String(order._id),
      invoiceId: String(order.invoice_id ?? ""),
      steadfastStatus: raw,
      from,
      to: plan.orderStatus,
      completes,
      codDue,
    };
    data.planned += 1;
    if (completes) {
      data.completes += 1;
      data.cod_to_complete += codDue;
    }
    bump(data.by_transition, `${from} -> ${plan.orderStatus} (${raw})`);
    if (data.sample.length < 5) data.sample.push(item);

    if (dryRun) continue;

    const now = new Date();
    const set: Record<string, unknown> = {
      order_status: plan.orderStatus,
      updated_at: now,
    };
    if (plan.timestampField) set[plan.timestampField] = now;
    if (completes) {
      Object.assign(set, {
        completed_at: now,
        paid_amount: Number(order.paid_amount ?? 0) + codDue,
        due_amount: 0,
      });
    }
    if (isSteadfastFinal(raw)) {
      set.cod_change = true;
      set.cod_changed_at = now;
    }

    try {
      // Guard on the order status AND the courier status we read: a webhook
      // that changed either one first makes this update match nothing.
      const updated = await OrderModel.findOneAndUpdate(
        {
          _id: order._id,
          order_status: from,
          steadfast_status: raw,
        },
        { $set: set },
        { new: true },
      );
      if (!updated) {
        data.skipped += 1;
        bump(data.skip_reasons, "changed while processing");
        data.planned -= 1;
        continue;
      }

      // The order has moved at this point. Everything below must still run for
      // a completed order, so each step is isolated: a failed history write
      // must not skip the customer count or the fulfillment request.
      data.applied += 1;

      try {
        await TrackingHistoryModel.create({
          order_id: order._id,
          consignment_id: order.steadfast_consignment_id,
          notification_type: "delivery_status",
          status: raw,
          tracking_message: `Stage sync: order moved ${from} -> ${plan.orderStatus}`,
          updated_at: now,
          raw_payload: { source: "steadfast_stage_sync", steadfast_status: raw },
        });
      } catch (historyError) {
        console.error("[steadfast-stage] history not saved:", {
          order_id: String(order._id),
          error: historyError instanceof Error ? historyError.message : historyError,
        });
      }

      if (completes) {
        try {
          if (order.customer) {
            await CustomerModel.findByIdAndUpdate(order.customer, {
              $inc: { total_completed_order: 1 },
            });
          }
        } catch (customerError) {
          console.error("[steadfast-stage] customer count not updated:", {
            order_id: String(order._id),
            error: customerError instanceof Error ? customerError.message : customerError,
          });
        }
        if (fulfillment) {
          try {
            await requestExternalOrderFulfillment({
              orderId: updated._id,
              trigger: "steadfast_sync",
            });
          } catch (fulfillmentError) {
            console.error("[steadfast-stage] fulfillment request failed:", {
              order_id: String(order._id),
              error: fulfillmentError instanceof Error ? fulfillmentError.message : fulfillmentError,
            });
          }
        }
      }
    } catch (error) {
      data.skipped += 1;
      bump(
        data.skip_reasons,
        `error: ${error instanceof Error ? error.message : "unknown"}`,
      );
      data.planned -= 1;
    }
  }

  return {
    kind: "done",
    message: dryRun
      ? `Dry run: ${data.planned} of ${data.in_batch} would change`
      : `Applied ${data.applied} of ${data.in_batch}`,
    data,
  };
}
