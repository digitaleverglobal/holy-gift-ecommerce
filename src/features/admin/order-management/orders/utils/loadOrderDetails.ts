import type { OrderDetailsProps } from "../types";
import { MAX_DETAIL_IDS } from "./chunkedOrders";
import { createRequestQueue } from "./requestQueue";

const runOrderRequest = createRequestQueue(2);

export async function loadOrderDetails(
  ids: string[],
  signal: AbortSignal,
  onProgress?: (loaded: number, total: number) => void,
): Promise<OrderDetailsProps[]> {
  const unique = [...new Set(ids)];
  const result = new Map<string, OrderDetailsProps>();
  // One failed batch cancels the rest: the caller needs every order or none.
  const batches = new AbortController();
  const cancelBatches = () => batches.abort(signal.reason);
  signal.addEventListener("abort", cancelBatches, { once: true });
  let firstError: unknown;

  const loadBatch = (batch: string[]) =>
    runOrderRequest(async () => {
      const controller = new AbortController();
      const abort = () => controller.abort();
      batches.signal.addEventListener("abort", abort, { once: true });
      const timeout = setTimeout(abort, 30000);
      try {
        batches.signal.throwIfAborted();
        const params = new URLSearchParams({
          detailIds: batch.join(","),
          limit: String(batch.length),
          page: "1",
          ref: "all",
        });
        const response = await fetch(`/api/admin/order-management?${params}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error("Unable to load complete orders");
        const payload = await response.json();
        const rows: OrderDetailsProps[] = payload?.data?.data;
        if (
          !Array.isArray(rows) ||
          rows.length !== batch.length ||
          rows.some(
            (row) =>
              row.details_pending ||
              !Array.isArray(row.items) ||
              !batch.includes(row._id),
          ) ||
          new Set(rows.map((row) => row._id)).size !== batch.length
        ) {
          throw new Error(
            "Some selected orders are no longer available. Refresh and try again.",
          );
        }
        return rows;
      } catch (error) {
        // Cancel here, before the queue frees this slot and starts the next
        // batch. The cancellations then reject the others with AbortError, so
        // keep this error as the one to report.
        if (!batches.signal.aborted) firstError = error;
        batches.abort();
        throw error;
      } finally {
        clearTimeout(timeout);
        batches.signal.removeEventListener("abort", abort);
      }
    }, batches.signal).then((rows) => {
      for (const row of rows) result.set(row._id, row);
      onProgress?.(result.size, unique.length);
    });

  const pending: Promise<void>[] = [];
  for (let offset = 0; offset < unique.length; offset += MAX_DETAIL_IDS) {
    pending.push(loadBatch(unique.slice(offset, offset + MAX_DETAIL_IDS)));
  }
  try {
    await Promise.all(pending);
  } catch (error) {
    batches.abort();
    // Settle the cancelled batches so none rejects unhandled
    await Promise.allSettled(pending);
    throw signal.aborted ? signal.reason : (firstError ?? error);
  } finally {
    signal.removeEventListener("abort", cancelBatches);
  }
  signal.throwIfAborted();
  return ids.map((id) => result.get(id)!);
}
