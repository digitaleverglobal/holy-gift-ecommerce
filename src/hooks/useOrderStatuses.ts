"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useOrderStatusStore } from "@/store/order-status-store";
import {
  fallbackExitsFor,
  resolveStatusFromList,
  type RegistryStatusConfig,
} from "@/features/admin/generalSettings/orderStatus/lib/orderStatusShared";

// ═══════════════════════════════════════════════════════════════
// useOrderStatuses — client entry point to the order status registry
// ═══════════════════════════════════════════════════════════════
// The single hook every order-flow surface uses to read statuses
// (Phase 3 swaps the static constants for this). Resolution helpers are
// shared with the server registry (orderStatusShared.ts) so the UI can
// never disagree with what the APIs enforce.

export interface UseOrderStatusesReturn {
  /** Active statuses, sorted for tabs/dropdowns (built-ins first, then customs) */
  statuses: RegistryStatusConfig[];
  /** Everything incl. inactive customs — for resolve() of historical orders */
  allStatuses: RegistryStatusConfig[];
  transitions: Record<string, string[]>;
  /** Label/color/icon lookup with graceful unknown-slug fallback */
  resolve: (slug: string | undefined | null) => RegistryStatusConfig;
  /** Allowed next statuses (effective map; fallback exits for inactive/unknown) */
  allowedNext: (current: string | undefined | null) => string[];
  loading: boolean;
  error: string | null;
  /** Force-refetch (after external mutations or manual refresh) */
  refresh: () => void;
}

export function useOrderStatuses(): UseOrderStatusesReturn {
  const statuses = useOrderStatusStore((s) => s.statuses);
  const transitions = useOrderStatusStore((s) => s.transitions);
  const fallbacks = useOrderStatusStore((s) => s.fallbacks);
  const loading = useOrderStatusStore((s) => s.loading);
  const error = useOrderStatusStore((s) => s.error);
  const fetchRegistry = useOrderStatusStore((s) => s.fetchRegistry);

  useEffect(() => {
    void fetchRegistry();
  }, [fetchRegistry]);

  const activeStatuses = useMemo(
    () =>
      statuses
        .filter((s) => s.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [statuses]
  );

  const resolve = useCallback(
    (slug: string | undefined | null): RegistryStatusConfig =>
      resolveStatusFromList(statuses, slug ?? ""),
    [statuses]
  );

  const allowedNext = useCallback(
    (current: string | undefined | null) => {
      if (!current) return [];
      const direct = transitions[current];
      if (direct) return [...direct];
      return fallbackExitsFor(fallbacks, resolve(current).actsAs);
    },
    [transitions, fallbacks, resolve]
  );

  return {
    statuses: activeStatuses,
    allStatuses: statuses,
    transitions,
    resolve,
    allowedNext,
    loading,
    error,
    refresh: () => void fetchRegistry(true),
  };
}
