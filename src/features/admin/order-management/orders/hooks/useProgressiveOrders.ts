"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { OrderDetailsProps } from "../types";
import { loadOrderDetails } from "../utils/loadOrderDetails";

export function useProgressiveOrders(source: OrderDetailsProps[]) {
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<{
    source: typeof source;
    rows: Record<string, OrderDetailsProps>;
  }>({ source, rows: {} });
  const [error, setError] = useState("");
  useEffect(() => {
    setState({ source, rows: {} });
  }, [source]);
  const lifetime = useMemo(
    () => ({ controller: new AbortController() }),
    [source],
  );
  useEffect(() => {
    if (lifetime.controller.signal.aborted)
      lifetime.controller = new AbortController();
    return () => lifetime.controller.abort();
  }, [lifetime]);
  const rows = state.source === source ? state.rows : {};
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
