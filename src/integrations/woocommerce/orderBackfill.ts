import "server-only";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import type { IIntegrationJob } from "@/features/admin/integrations/schema/integrationJob.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { integrationLog } from "@/integrations/core/logger";
import { loadWooCredentials } from "./credentials";
import { WooCommerceClient } from "./client";
import { importWooOrder, inactiveOrderProductIds } from "./orderSync";
import {
  isBackfillableWooOrderStatus,
  toWooGmtParam,
} from "./orderRecoveryLogic";
import type { WooOrder } from "./types";

const PAGE_SIZE = 50;
// 200 pages x 50 = 10k orders: far above one store's 92-day volume, but stops
// a misbehaving pagination header from looping forever.
const MAX_PAGES = 200;
const MAX_RECORDED_FAILURES = 50;

export interface WooOrderBackfillPayload {
  run_id: string;
  from: string;
  to: string;
}

/**
 * Re-import orders created in a time window straight from the WooCommerce
 * REST API — recovers orders whose webhook never arrived (e.g. Woo disabled
 * the webhook after failed deliveries). Uses the same skip rules and the same
 * importWooOrder as the webhook path; importWooOrder upserts on
 * (connected_store_id, external_order_id), so re-running is safe.
 */
export async function runWooOrderBackfill(job: IIntegrationJob) {
  const payload = job.payload as WooOrderBackfillPayload | undefined;
  if (!payload?.run_id || !payload.from || !payload.to) {
    throw new Error("Order backfill job has no window");
  }
  const storeId = job.connected_store_id.toString();
  const from = new Date(payload.from);
  const to = new Date(payload.to);

  const counts = {
    fetched: 0,
    created: 0,
    updated: 0,
    skipped: 0,
    ignored_inactive_products: 0,
    failed: 0,
  };
  const failures: Array<{ external_order_id: string; message: string }> = [];

  // Only touch the run this job belongs to — a newer request replaces it.
  const runFilter = {
    _id: job.connected_store_id,
    "last_order_backfill.run_id": payload.run_id,
  };
  const saveProgress = (extra: Record<string, unknown> = {}) =>
    ConnectedStoreModel.updateOne(runFilter, {
      $set: {
        ...Object.fromEntries(
          Object.entries({ ...counts, failures, ...extra }).map(
            ([key, value]) => [`last_order_backfill.${key}`, value],
          ),
        ),
      },
    });

  await saveProgress({ status: "running", started_at: new Date() });
  integrationLog("woocommerce.order_backfill_started", {
    store_id: storeId,
    run_id: payload.run_id,
    from: payload.from,
    to: payload.to,
  });

  try {
    const store = await ConnectedStoreModel.findById(storeId)
      .select("normalized_url is_active")
      .lean();
    if (!store) throw new Error("Connected store not found");
    if (store.is_active === false) {
      throw new Error(
        "Order processing is inactive for this store. Set it active, then run the backfill again.",
      );
    }
    const client = new WooCommerceClient(
      store.normalized_url,
      await loadWooCredentials(storeId),
    );

    let page = 1;
    let totalPages = 1;
    do {
      const response = await client.get<WooOrder[]>("orders", {
        after: toWooGmtParam(from),
        before: toWooGmtParam(to),
        dates_are_gmt: true,
        orderby: "date",
        order: "asc",
        per_page: PAGE_SIZE,
        page,
      });
      totalPages = Number(response.headers.get("x-wp-totalpages") || 1);

      for (const order of response.data || []) {
        counts.fetched++;
        const externalId = String(order.id);
        if (!isBackfillableWooOrderStatus(order.status)) {
          counts.skipped++;
          continue;
        }
        try {
          if ((await inactiveOrderProductIds(storeId, order)).length) {
            counts.ignored_inactive_products++;
            continue;
          }
          const existed = await OrderModel.exists({
            connected_store_id: job.connected_store_id,
            external_order_id: externalId,
          });
          const imported = await importWooOrder(storeId, order);
          if (!imported) counts.skipped++; // created before the store was connected
          else if (existed) counts.updated++;
          else counts.created++;
        } catch (error) {
          counts.failed++;
          if (failures.length < MAX_RECORDED_FAILURES) {
            failures.push({
              external_order_id: externalId,
              message: (error instanceof Error
                ? error.message
                : "Unknown error"
              ).slice(0, 300),
            });
          }
          integrationLog(
            "woocommerce.order_backfill_order_failed",
            {
              store_id: storeId,
              run_id: payload.run_id,
              external_order_id: externalId,
              error: error instanceof Error ? error.message : String(error),
            },
            "warn",
          );
        }
      }
      await saveProgress();
      page++;
    } while (page <= totalPages && page <= MAX_PAGES);

    await saveProgress({ status: "completed", finished_at: new Date() });
    integrationLog("woocommerce.order_backfill_completed", {
      store_id: storeId,
      run_id: payload.run_id,
      ...counts,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Order backfill failed";
    await saveProgress({
      status: "failed",
      finished_at: new Date(),
      error_message: message.slice(0, 1000),
    });
    integrationLog(
      "woocommerce.order_backfill_failed",
      { store_id: storeId, run_id: payload.run_id, error: message, ...counts },
      "error",
    );
    // Not rethrown: a whole-run failure (bad credentials, store inactive) is
    // reported on the store for the admin to fix and re-run; automatic queue
    // retries would just repeat it.
  }
}
