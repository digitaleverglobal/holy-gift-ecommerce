"use client";
import { useState, useRef, useEffect } from "react";
import { FraudCheckResult } from "@/lib/api/fraud-check";

interface CourierHistoryDisplayProps {
  phone: string | null | undefined;
  historyData?: FraudCheckResult | null; // Pre-fetched data from parent
}

/**
 * Component that displays fraud check data for a phone number
 * Uses pre-fetched data passed from parent component to avoid individual API calls
 * Falls back to client-side fetch if data is not provided (for backward compatibility)
 */
export function CourierHistoryDisplay({ phone, historyData }: CourierHistoryDisplayProps) {
  const [fallbackHistory, setFallbackHistory] = useState<FraudCheckResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const hasFetchedRef = useRef(false);

  // Use pre-fetched data if available
  const history = historyData ?? fallbackHistory;

  // Reset loading/error when historyData is provided
  useEffect(() => {
    if (historyData) {
      setLoading(false);
      setError(false);
    }
  }, [historyData]);

  // Fallback: Only fetch if no data provided and we haven't fetched yet
  useEffect(() => {
    if (!historyData && !hasFetchedRef.current && phone) {
      hasFetchedRef.current = true;
      setLoading(true);
      import("@/lib/api/fraud-check").then(({ fetchFraudCheck }) => {
        fetchFraudCheck(phone)
          .then((result) => {
            setFallbackHistory(result);
            setError(false);
          })
          .catch((err) => {
            console.error("Failed to load fraud check data:", err);
            setError(true);
          })
          .finally(() => {
            setLoading(false);
          });
      });
    }
  }, [phone, historyData]);

  const success = history?.total_delivered || 0;
  const failed = history?.total_cancel || 0;
  const total = success + failed;
  const successPercent = total > 0 ? (success / total) * 100 : 0;
  const failedPercent = total > 0 ? (failed / total) * 100 : 0;

  if (loading) {
    return (
      <div className="flex flex-col gap-2 min-w-[200px]">
        <div className="w-full h-2 rounded-lg bg-gray-200 animate-pulse" />
        <div className="flex justify-between gap-2 text-xs">
          <span className="rounded font-semibold text-gray-400">
            Loading...
          </span>
        </div>
      </div>
    );
  }

  // Show loading placeholder when phone exists but no data yet
  if (!loading && phone && !history) {
    return (
      <div className="flex flex-col gap-2 min-w-[200px]">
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
      <div className="flex flex-col gap-2 min-w-[200px]">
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
    <div className="flex flex-col gap-2 min-w-[200px]">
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
