"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { OrderDetailsProps } from "../types";
import { loadOrderDetails } from "../utils/loadOrderDetails";

const DETAIL_BATCH_SIZE = 20;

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

/**
 * Ids that still need a detail request: visible, still pending, not loaded,
 * and not skipped (already being loaded, or failed and waiting for Retry).
 * Scrolling therefore never re-requests a row, and never cancels a request
 * that is already running.
 */
export function idsToLoad(
  visibleIds: string[],
  pendingIds: Set<string>,
  loaded: Record<string, unknown>,
  skip: Set<string>,
): string[] {
  return visibleIds.filter(
    (id) => pendingIds.has(id) && !loaded[id] && !skip.has(id),
  );
}

/**
 * `source` is the full row list (it grows while chunks load). `generation`
 * changes only when the server sends a new result (filter change or
 * router.refresh()), which is when loaded details are pruned.
 */
export function useProgressiveOrders(
  source: OrderDetailsProps[],
  generation: unknown,
) {
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const [details, setDetails] = useState<Record<string, OrderDetailsProps>>(
    {},
  );
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const inFlight = useRef(new Set<string>());
  const failed = useRef(new Set<string>());
  // Aborted on unmount only - not on scroll, chunk arrival or refresh.
  const lifetime = useRef(new AbortController());
  useEffect(() => {
    if (lifetime.current.signal.aborted) {
      // Remount (React strict mode): requests of the old controller were
      // cancelled, so their ids must be requestable again.
      lifetime.current = new AbortController();
      inFlight.current.clear();
    }
    const controller = lifetime.current;
    return () => controller.abort();
  }, []);

  // Keep loaded details for orders that are still listed after a refresh;
  // drop the rest so a long session does not accumulate old pages.
  const [seenGeneration, setSeenGeneration] = useState(generation);
  if (seenGeneration !== generation) {
    setSeenGeneration(generation);
    const listed = new Set(source.map((row) => row._id));
    setDetails((previous) =>
      Object.fromEntries(
        Object.entries(previous).filter(([id]) => listed.has(id)),
      ),
    );
  }

  const data = useMemo(() => {
    const rows = mergeSourceRows(source, details);
    return source.map((row) => rows[row._id] || row);
  }, [source, details]);

  const pending = useMemo(
    () =>
      new Set(data.filter((row) => row.details_pending).map((row) => row._id)),
    [data],
  );

  useEffect(() => {
    const ids = idsToLoad(
      visibleIds,
      pending,
      details,
      new Set([...inFlight.current, ...failed.current]),
    );
    if (!ids.length) return;
    const signal = lifetime.current.signal;
    for (let i = 0; i < ids.length; i += DETAIL_BATCH_SIZE) {
      const batch = ids.slice(i, i + DETAIL_BATCH_SIZE);
      batch.forEach((id) => inFlight.current.add(id));
      setError("");
      loadOrderDetails(batch, signal)
        .then((loaded) => {
          if (signal.aborted) return;
          setDetails((previous) => ({
            ...previous,
            ...Object.fromEntries(loaded.map((row) => [row._id, row])),
          }));
        })
        .catch((loadError) => {
          if (signal.aborted) return;
          batch.forEach((id) => failed.current.add(id));
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load order details",
          );
        })
        .finally(() => {
          if (!signal.aborted)
            batch.forEach((id) => inFlight.current.delete(id));
        });
    }
    // `revision` lets Retry re-run this after a failed batch.
  }, [visibleIds, pending, details, revision]);

  const onVisibleOrdersChange = useCallback((ids: string[]) => {
    setVisibleIds((previous) =>
      previous.join(",") === ids.join(",") ? previous : ids,
    );
  }, []);
  const ensureCompleteOrders = useCallback(
    async (
      selection: OrderDetailsProps[],
      onProgress?: (loaded: number, total: number) => void,
    ) => {
      // Fresh detail reads for every selected order, including offscreen ones.
      const signal = lifetime.current.signal;
      const complete = await loadOrderDetails(
        selection.map((row) => row._id),
        signal,
        onProgress,
      );
      signal.throwIfAborted();
      return complete;
    },
    [],
  );
  return {
    data,
    onVisibleOrdersChange,
    ensureCompleteOrders,
    error,
    retry: useCallback(() => {
      failed.current.clear();
      setError("");
      setRevision((value) => value + 1);
    }, []),
  };
}
