"use client";
import { useState, useEffect } from "react";
import { runOrderRequest } from "../utils/requestQueue";
import {
  FraudCheckResult,
  fetchFreshFraudCheck,
  getCachedFraudCheck,
} from "@/lib/api/fraud-check";

interface CourierHistoryDisplayProps {
  fresh?: boolean;
  refreshKey?: unknown;
  phone: string | null | undefined;
  historyData?: FraudCheckResult | null; // Pre-fetched data from parent
}

/**
 * Component that displays fraud check data for a phone number
 * Uses pre-fetched data passed from parent component to avoid individual API calls
 * Falls back to client-side fetch if data is not provided (for backward compatibility)
 */
export function CourierHistoryDisplay({ phone, historyData, fresh = false, refreshKey }: CourierHistoryDisplayProps) {
  // Rows are unmounted while scrolled out of view; start from the shared
  // cache so remounting does not flash "Loading..." or refetch.
  const [fallbackHistory, setFallbackHistory] = useState<FraudCheckResult | null>(
    () => (phone ? getCachedFraudCheck(phone) : null),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  // Use pre-fetched data if available
  const history = historyData ?? fallbackHistory;

  // Reset loading/error when historyData is provided
  useEffect(() => {
    if (historyData) {
      setLoading(false);
      setError(false);
    }
  }, [historyData]);

  useEffect(() => {
    const controller = new AbortController();
    const cached = phone && !historyData ? getCachedFraudCheck(phone) : null;
    setFallbackHistory(cached);
    setError(false);
    setLoading(Boolean(phone && !historyData && !cached));
    if (phone && !historyData && !cached) {
      const task = async () => {
        if (fresh) return fetchFreshFraudCheck(phone, controller.signal);
        const { fetchFraudCheck } = await import("@/lib/api/fraud-check");
        return fetchFraudCheck(phone);
      };
      void runOrderRequest(task, controller.signal).then((result) => {
        if (!controller.signal.aborted) setFallbackHistory(result);
      }).catch(() => {
        if (!controller.signal.aborted) setError(true);
      }).finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    }
    return () => controller.abort();
  }, [phone, historyData, fresh, refreshKey]);

  const success = history?.total_delivered || 0;
  const failed = history?.total_cancel || 0;
  const total = success + failed;
  const successPercent = total > 0 ? (success / total) * 100 : 0;
  const failedPercent = total > 0 ? (failed / total) * 100 : 0;

  if (loading) {
    return (
      <div className="flex flex-col gap-2 min-w-0 w-full">
        <div className="w-full h-2 rounded-lg bg-gray-200 animate-pulse" />
        <div className="flex justify-between gap-2 text-xs">
          <span className="rounded font-semibold text-gray-400">
            Loading...
          </span>
        </div>
      </div>
    );
  }

  if (error) return <span className="text-xs text-gray-500">Courier history unavailable</span>;

  // Show loading placeholder when phone exists but no data yet
  if (!loading && phone && !history) {
    return (
      <div className="flex flex-col gap-2 min-w-0 w-full">
        <div className="w-full h-2 rounded-lg bg-gray-200" />
        <div className="flex justify-between gap-2 text-xs">
          <span className="rounded font-semibold text-gray-400">
            No data
          </span>
        </div>
      </div>
    );
  }

  // Show zeros for errors or no data
  if (error || !history || history.total_parcels === 0) {
    return (
      <div className="flex flex-col gap-2 min-w-0 w-full">
        <div className="w-full h-2 rounded-lg bg-gray-200" />
        <div className="flex justify-between gap-2 text-xs">
          <span className="rounded font-semibold">
            <strong>To:</strong> 0
          </span>
          <span className="text-emerald-500 rounded font-semibold">
            <strong>Su:</strong> 0
          </span>
          <span className="text-red-600 rounded font-semibold">
            <strong>Fa:</strong> 0
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 min-w-0 w-full">
      {/* Success/Failure Bar */}
      <div className="w-full h-2 rounded-lg flex overflow-hidden bg-gray-200">
        {total > 0 ? (
          <>
            <div
              className="h-full bg-emerald-600"
              style={{
                flexBasis: `${successPercent}%`,
                flexGrow: 0,
                flexShrink: 0,
              }}
            />
            <div
              className="h-full bg-red-600"
              style={{
                flexBasis: `${failedPercent}%`,
                flexGrow: 0,
                flexShrink: 0,
              }}
            />
          </>
        ) : (
          <div className="w-full h-full bg-gray-200" />
        )}
      </div>

      {/* Stats */}
      <div className="flex justify-between gap-2 text-xs">
        <span className="rounded font-semibold">
          <strong>To:</strong> {total}
        </span>
        <span className="text-emerald-500 rounded font-semibold">
          <strong>Su:</strong> {success}
        </span>
        <span className="text-red-600 rounded font-semibold">
          <strong>Fa:</strong> {failed}
        </span>
      </div>
    </div>
  );
}
