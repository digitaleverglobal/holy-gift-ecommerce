import type { OrderDetailsProps } from "../types";
import { createRequestQueue } from "./requestQueue";

const runOrderRequest = createRequestQueue(2);

export async function loadOrderDetails(
  ids: string[],
  signal: AbortSignal,
): Promise<OrderDetailsProps[]> {
  const unique = [...new Set(ids)];
  const result = new Map<string, OrderDetailsProps>();
  for (let offset = 0; offset < unique.length; offset += 20) {
    const batch = unique.slice(offset, offset + 20);
    const params = new URLSearchParams({
      detailIds: batch.join(","),
      limit: "20",
      page: "1",
      ref: "all",
    });
    const orders = await runOrderRequest(async () => {
      const controller = new AbortController();
      const abort = () => controller.abort();
      signal.addEventListener("abort", abort, { once: true });
      const timeout = setTimeout(abort, 30000);
      try {
        signal.throwIfAborted();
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
      } finally {
        clearTimeout(timeout);
        signal.removeEventListener("abort", abort);
      }
    }, signal);
    signal.throwIfAborted();
    for (const row of orders) result.set(row._id, row);
  }
  return ids.map((id) => result.get(id)!);
}
