"use client";
import { useEffect, useState, useRef } from "react";
import {
  fetchFraudCheck,
  FraudCheckResult,
} from "@/lib/api/fraud-check";

interface CourierHistoryDisplayProps {
  phone: string | null | undefined;
}

/**
 * Component that lazy-loads and displays fraud check data for a phone number
 * Uses the new internal fraud check API
 * Only fetches when the component is mounted (visible in viewport)
 */
export function CourierHistoryDisplay({ phone }: CourierHistoryDisplayProps) {
  const [history, setHistory] = useState<FraudCheckResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const hasFetchedRef = useRef(false);

  useEffect(() => {
    if (!phone) {
      setLoading(false);
      return;
    }

    // Prevent double fetch in React Strict Mode
    if (hasFetchedRef.current) {
      return;
    }

    hasFetchedRef.current = true;

    const loadHistory = async () => {
      try {
        const result = await fetchFraudCheck(phone);
        setHistory(result);
        setError(false);
      } catch (err) {
        console.error("Failed to load fraud check data:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, [phone]);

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
