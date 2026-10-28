"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { OrderDetailsProps } from "../types";
import { loadOrderDetails } from "../utils/loadOrderDetails";

// Reconcile a fresh server list with previously loaded detail rows: summary
// fields come from the fresh list, heavy fields (items, staff notes...) stay
// from the cache so a refresh does not re-request details already on screen.
// Summary stubs also carry `items: []`, so the `details_pending` flag — not
// the items array — tells a cached stub apart from loaded details. Treating
// a cached stub as "has details" used to flip `details_pending` to false on
// every router.refresh(), leaving rows as invoice-only with no products and
// no retry until a full page reload.
export function mergeSourceRows(
  source: OrderDetailsProps[],
  cachedRows: Record<string, OrderDetailsProps>,
): Record<string, OrderDetailsProps> {
  const rows: Record<string, OrderDetailsProps> = {};
  for (const stub of source) {
    const cached = cachedRows[stub._id];
    if (!cached) {
      rows[stub._id] = stub;
      continue;
    }
    const hasDetails =
      Array.isArray(cached.items) && cached.details_pending !== true;
    rows[stub._id] = {
      ...cached,
      ...stub,
      ...(hasDetails ? { items: cached.items, details_pending: false } : {}),
    };
  }
  return rows;
}

export function useProgressiveOrders(source: OrderDetailsProps[]) {
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{
    source: typeof source;
    rows: Record<string, OrderDetailsProps>;
  }>({ source, rows: {} });
  const [error, setError] = useState("");
  // Render-phase adjustment (React re-renders before effects run, so the
  // batched detail fetch below never sees half-merged rows). Merging instead
  // of wiping keeps loaded details alive across server refreshes — previously
  // every router.refresh() threw the cache away and re-fetched all visible
  // rows, which was a large part of the database load on this page.
  if (state.source !== source) {
    setState({ source, rows: mergeSourceRows(source, state.rows) });
  }
  const lifetime = useMemo(
    () => ({ controller: new AbortController() }),
    [source],
  );
  useEffect(() => {
    if (lifetime.controller.signal.aborted)
      lifetime.controller = new AbortController();
    return () => lifetime.controller.abort();
  }, [lifetime]);
  const rows =
    state.source === source ? state.rows : mergeSourceRows(source, state.rows);
  const data = useMemo(
    () => source.map((row) => rows[row._id] || row),
    [source, rows],
  );
  const pendingIds = data
    .filter((row) => row.details_pending && visibleIds.includes(row._id))
    .map((row) => row._id)
    .join(",");

  useEffect(() => {
    setError("");
    if (!pendingIds) return;
    const controller = new AbortController();
    const abort = () => controller.abort();
    lifetime.controller.signal.addEventListener("abort", abort, { once: true });
    void (async () => {
      try {
        const ids = pendingIds.split(",");
        for (let i = 0; i < ids.length; i += 20) {
          const loaded = await loadOrderDetails(
            ids.slice(i, i + 20),
            controller.signal,
          );
          if (controller.signal.aborted) return;
          setState((previous) => ({
            source,
            rows: {
              ...(previous.source === source ? previous.rows : {}),
              ...Object.fromEntries(loaded.map((row) => [row._id, row])),
            },
          }));
        }
      } catch (error) {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : "Unable to load order details",
          );
      }
    })();
    return () => {
      controller.abort();
      lifetime.controller.signal.removeEventListener("abort", abort);
    };
  }, [pendingIds, source, revision, lifetime]);

  const onVisibleOrdersChange = useCallback((ids: string[]) => {
    setVisibleIds((previous) =>
      previous.join(",") === ids.join(",") ? previous : ids,
    );
  }, []);
  const ensureCompleteOrders = useCallback(
    async (selection: OrderDetailsProps[]) => {
      // Fresh detail reads for every selected order, including offscreen ones.
      const complete = await loadOrderDetails(
        selection.map((row) => row._id),
        lifetime.controller.signal,
      );
      lifetime.controller.signal.throwIfAborted();
      return complete;
    },
    [lifetime],
  );
  return {
    data,
    onVisibleOrdersChange,
    ensureCompleteOrders,
    error,
    retry: () => setRevision((value) => value + 1),
  };
}
