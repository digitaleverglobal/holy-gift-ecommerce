"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { OrderDetailsProps } from "../types";
import {
  appendUniqueRows,
  buildChunkQuery,
  expectedPageRows,
  nextChunk,
} from "../utils/chunkedOrders";

const CHUNK_TIMEOUT_MS = 60_000;

type Progress = {
  initial: OrderDetailsProps[];
  queryString: string;
  rows: OrderDetailsProps[];
  // Rows of the previous result for the same query, shown past `fetched`
  // until their chunk reloads. Most table actions call router.refresh(); without
  // this the table would shrink to the first chunk and lose the scroll position.
  stale: OrderDetailsProps[];
  fetched: number;
  done: boolean;
  error: string;
};

const fresh = (
  initial: OrderDetailsProps[],
  queryString: string,
  stale: OrderDetailsProps[] = [],
): Progress => ({
  initial,
  queryString,
  rows: initial,
  stale,
  fetched: initial.length,
  done: false,
  error: "",
});

/** Fresh rows first, then not-yet-reloaded rows of the previous result. */
export function withStaleTail<T extends { _id: string }>(
  rows: T[],
  stale: T[],
  fetched: number,
): T[] {
  if (stale.length <= fetched) return rows;
  const ids = new Set(rows.map((row) => row._id));
  return [...rows, ...stale.slice(fetched).filter((row) => !ids.has(row._id))];
}

async function fetchChunk(
  query: string,
  signal: AbortSignal,
): Promise<OrderDetailsProps[]> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal.addEventListener("abort", abort, { once: true });
  const timeout = setTimeout(abort, CHUNK_TIMEOUT_MS);
  try {
    const response = await fetch(`/api/admin/order-management?${query}`, {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) throw new Error("Unable to load the remaining orders");
    const payload = await response.json();
    const rows = payload?.data?.data;
    if (!Array.isArray(rows))
      throw new Error("Unable to load the remaining orders");
    return rows;
  } catch (error) {
    if (signal.aborted) throw error;
    if (controller.signal.aborted)
      throw new Error("Loading the remaining orders timed out");
    throw error;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener("abort", abort);
  }
}

/**
 * Completes a large order page in the background. `initial` is the first
 * chunk rendered by the server; a new `initial` (filter change or
 * router.refresh()) cancels the old run and starts over from it.
 */
export function useChunkedOrders({
  initial,
  total,
  page,
  limit,
  queryString,
  enabled,
}: {
  initial: OrderDetailsProps[];
  total: number;
  page: number;
  limit: number;
  queryString: string;
  enabled: boolean;
}) {
  const expected = enabled
    ? expectedPageRows(total, page, limit)
    : initial.length;
  const [state, setState] = useState<Progress>(() =>
    fresh(initial, queryString),
  );
  const [attempt, setAttempt] = useState(0);
  // Render-phase reset on a new server result. A refresh of the same query
  // keeps the previous rows as a stale tail; a different filter/page does not.
  const restart = () =>
    fresh(
      initial,
      queryString,
      enabled && state.queryString === queryString
        ? withStaleTail(state.rows, state.stale, state.fetched)
        : [],
    );
  if (state.initial !== initial) setState(restart());
  const current = state.initial === initial ? state : restart();
  const progressRef = useRef(current);
  progressRef.current = current;

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    void (async () => {
      // Resume from what is already loaded (matters for retry).
      const { stale } = progressRef.current;
      let { rows, fetched } = progressRef.current;
      try {
        for (
          let chunk = nextChunk({ page, limit, expected, fetched });
          chunk;
          chunk = nextChunk({ page, limit, expected, fetched })
        ) {
          const received = await fetchChunk(
            buildChunkQuery(queryString, chunk),
            controller.signal,
          );
          if (controller.signal.aborted) return;
          // Fewer orders match than when the first chunk was counted.
          const done = received.length === 0;
          rows = appendUniqueRows(rows, received);
          fetched += received.length;
          setState({
            initial,
            queryString,
            rows,
            stale,
            fetched,
            done,
            error: "",
          });
          if (done) return;
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setState({
          initial,
          queryString,
          rows,
          stale: [],
          fetched,
          done: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to load the remaining orders",
        });
      }
    })();
    return () => controller.abort();
  }, [initial, enabled, page, limit, expected, queryString, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  const complete = !enabled || current.done || current.fetched >= expected;
  const rows = useMemo(
    () =>
      complete
        ? current.rows
        : withStaleTail(current.rows, current.stale, current.fetched),
    [complete, current.rows, current.stale, current.fetched],
  );

  return {
    rows,
    loaded: current.rows.length,
    expected,
    loading: !complete && !current.error,
    complete,
    error: current.error,
    retry,
  };
}
