"use client";

import { useEffect, useState, useRef } from "react";
import { X, CheckCircle, XCircle, Loader2, Info } from "lucide-react";

interface OrderProgress {
  index: number;
  total: number;
  invoice: string;
  status: "sending" | "success" | "failed";
  trackingCode?: string;
  error?: string;
}

interface SteadfastProgressDialogProps {
  isOpen: boolean;
  onClose: () => void;
  orderIds: string[];
  accountId?: string;
  onComplete?: (results: {
    success: number;
    failed: number;
    skipped: number;
    details: {
      success: any[];
      failed: any[];
      skipped: any[];
    };
  }) => void;
}

interface ProgressEvent {
  type: "progress" | "complete" | "error" | "no_orders";
  data?: any;
  current?: number;
  total?: number;
  currentInvoice?: string;
  invoice?: string; // For backward compatibility
  status?: string;
  trackingCode?: string;
  error?: string;
  summary?: {
    total: number;
    success: number;
    failed: number;
    skipped: number;
  };
  results?: {
    success: any[];
    failed: any[];
    skipped: any[];
  };
  message?: string;
}

// Give up on the UI only after this long with no progress. The server job keeps
// running independently of this dialog, so this is not a cap on batch size.
const STALL_TIMEOUT_MS = 5 * 60 * 1000;

export function SteadfastProgressDialog({
  isOpen,
  onClose,
  orderIds,
  accountId,
  onComplete,
}: SteadfastProgressDialogProps) {
  const [current, setCurrent] = useState(0);
  const [total, setTotal] = useState(0);
  const [currentInvoice, setCurrentInvoice] = useState<string>("");
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [noOrdersMessage, setNoOrdersMessage] = useState<string | null>(null);
  const [isTimeout, setIsTimeout] = useState(false);
  const [summary, setSummary] = useState<{
    total: number;
    success: number;
    failed: number;
    skipped: number;
  } | null>(null);
  const [recentOrders, setRecentOrders] = useState<OrderProgress[]>([]);
  const [failureGroups, setFailureGroups] = useState<{ reason: string; count: number }[]>([]);
  const eventSourceRef = useRef<EventSource | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const doneRef = useRef(false);
  const lastProgressRef = useRef(0);
  // Use ref for onComplete to avoid triggering effect re-runs
  const onCompleteRef = useRef(onComplete);
  // Update ref when onComplete changes
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!isOpen || !orderIds.length) {
      // Cleanup on close
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      return;
    }

    // Reset state when opening
    setCurrent(0);
    setTotal(orderIds.length);
    setCurrentInvoice("");
    setIsComplete(false);
    setError(null);
    setNoOrdersMessage(null);
    setSummary(null);
    setFailureGroups([]);
    setRecentOrders([]);
    setIsTimeout(false);

    // Stall timer: re-armed on every progress advance, so a long batch is not cut off
    // by a fixed budget. It only fires when no progress has arrived for STALL_TIMEOUT_MS.
    doneRef.current = false;
    lastProgressRef.current = 0;
    const markDone = () => {
      doneRef.current = true;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
    const armStallTimer = () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => {
        if (doneRef.current) return;
        console.warn("Dialog stalled - no progress; forcing closable state");
        doneRef.current = true;
        setIsComplete(true);
        setIsTimeout(true);
        setError(`No progress for ${STALL_TIMEOUT_MS / 60000} minutes. ${lastProgressRef.current > 0 ? `${lastProgressRef.current} orders processed. ` : ""}Processing may continue in the background. Please check orders page for results.`);
      }, STALL_TIMEOUT_MS);
    };
    armStallTimer();

    // Start the bulk operation and connect to SSE
    const startBulkOperation = async () => {
      // Local flag to track if operation completed successfully
      let operationCompleted = false;

      try {
        console.log("Starting Steadfast bulk operation with", orderIds.length, "orders");

        // First, initiate the bulk operation
        const initiateResponse = await fetch("/api/admin/orders/steadfast/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderIds,
            account_id: accountId,
          }),
        });

        if (!initiateResponse.ok) {
          markDone();
          const errorData = await initiateResponse.json();
          setError(errorData.message || "Failed to start bulk operation");
          setIsComplete(true);
          return;
        }

        const { jobId } = await initiateResponse.json();
        console.log("Job ID:", jobId);

        // Connect to SSE stream
        const eventSource = new EventSource(
          `/api/admin/orders/steadfast/stream?jobId=${jobId}`
        );
        eventSourceRef.current = eventSource;

        eventSource.addEventListener("progress", (e: MessageEvent) => {
          try {
            const data: ProgressEvent = JSON.parse(e.data);
            console.log("SSE progress:", data);

            if (data.type === "no_orders") {
              markDone();
              // No orders found to process
              setNoOrdersMessage(data.message || "No valid orders found to process. Orders may already be sent or not in confirmed status.");
              setIsComplete(true);
              eventSource.close();
              return;
            }

            if (data.type === "progress") {
              setCurrent(data.current || 0);
              setTotal(data.total || 0);
              setCurrentInvoice(data.currentInvoice || "");
              if ((data.current || 0) > lastProgressRef.current) {
                lastProgressRef.current = data.current || 0;
                armStallTimer();
              }

              // Add to recent orders
              if (data.currentInvoice && data.status) {
                setRecentOrders((prev) => {
                  const newOrder: OrderProgress = {
                    index: data.current || 0,
                    total: data.total || 0,
                    invoice: data.currentInvoice || "Unknown",
                    status:
                      data.status === "success"
                        ? "success"
                        : data.status === "error"
                        ? "failed"
                        : "sending",
                    trackingCode: data.trackingCode,
                    error: data.error,
                  };

                  // Keep only last 5 visible
                  const updated = [newOrder, ...prev].slice(0, 5);
                  return updated;
                });
              }
            } else if (data.type === "complete") {
              // Mark operation as completed to prevent error handling
              operationCompleted = true;

              // Operation finished: stop the stall timer
              markDone();

              // Call onComplete callback with results for toast notification
              if (onCompleteRef.current && data.results) {
                onCompleteRef.current({
                  success: data.summary?.success || 0,
                  failed: data.summary?.failed || 0,
                  skipped: data.summary?.skipped || 0,
                  details: data.results,
                });
              }

              // Set complete state to show final message
              setIsComplete(true);
              setSummary(data.summary || null);

              // Group failures by reason so the user sees each cause once, with a count
              const groups = new Map<string, number>();
              for (const f of data.results?.failed || []) {
                const reason = String(f?.error || "Unknown error");
                groups.set(reason, (groups.get(reason) || 0) + 1);
              }
              setFailureGroups(
                Array.from(groups, ([reason, count]) => ({ reason, count })).sort(
                  (a, b) => b.count - a.count,
                ),
              );

              // Close SSE connection after a delay
              setTimeout(() => {
                eventSource.close();
              }, 1000);
            } else if (data.type === "error") {
              markDone();
              setError(data.data?.message || data.message || "An error occurred");
              setIsComplete(true);
              eventSource.close();
            }
          } catch (err) {
            console.error("Error parsing SSE data:", err);
          }
        });

        eventSource.addEventListener("error", (e: Event) => {
          // Don't set error if operation already completed successfully
          if (operationCompleted) return;
          console.error("SSE connection error:", e);
          markDone();
          setError("Connection lost. Please check your internet connection.");
          setIsComplete(true);
          eventSource.close();
        });
      } catch (err) {
        console.error("Failed to start bulk operation:", err);
        markDone();
        setError(
          err instanceof Error ? err.message : "Failed to start bulk operation"
        );
        setIsComplete(true);
      }
    };

    startBulkOperation();

    // Cleanup on unmount
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [isOpen, orderIds, accountId]);

  const progressPercent = total > 0 ? Math.round((current / total) * 100) : 0;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-orange-50 to-orange-100">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-500 rounded-lg">
              {isComplete ? (
                <CheckCircle className="h-5 w-5 text-white" />
              ) : error || noOrdersMessage ? (
                <XCircle className="h-5 w-5 text-white" />
              ) : (
                <Loader2 className="h-5 w-5 text-white animate-spin" />
              )}
            </div>
            <div>
              <h3 className="font-semibold text-lg">
                {isComplete
                  ? "Processing Complete"
                  : error || noOrdersMessage
                  ? isTimeout
                    ? "Processing Timeout"
                    : "Processing Failed"
                  : "Sending to Steadfast"}
              </h3>
              <p className="text-sm text-gray-600">
                {isComplete && !error && !noOrdersMessage
                  ? "Completed!"
                  : !isComplete && !error && !noOrdersMessage
                  ? "Processing orders..."
                  : ""}
              </p>
            </div>
          </div>
          {/* Always allow closing */}
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {error ? (
            <div className="flex flex-col items-center justify-center py-12">
              {isTimeout ? (
                <Info className="h-16 w-16 text-amber-500 mb-4" />
              ) : (
                <XCircle className="h-16 w-16 text-red-500 mb-4" />
              )}
              <p className="text-lg font-semibold mb-2">
                {isTimeout ? "Processing Timeout" : "Processing Failed"}
              </p>
              <p className="text-gray-600 text-center mb-4">{error}</p>

              {/* Show progress if timeout happened */}
              {isTimeout && (current > 0 || recentOrders.length > 0) && (
                <div className="w-full max-w-sm mb-4 p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm font-medium mb-2">Progress before timeout:</p>
                  <div className="text-center">
                    <span className="text-2xl font-bold text-orange-600">{current}</span>
                    <span className="text-gray-500"> / {total}</span>
                  </div>
                  {recentOrders.length > 0 && (
                    <div className="mt-3 space-y-2 max-h-32 overflow-y-auto">
                      {recentOrders.slice(0, 3).map((order) => (
                        <div key={`${order.invoice}-${order.index}`} className="flex items-center gap-2 text-sm">
                          {order.status === "success" ? (
                            <CheckCircle className="h-4 w-4 text-green-500" />
                          ) : order.status === "failed" ? (
                            <XCircle className="h-4 w-4 text-red-500" />
                          ) : (
                            <Loader2 className="h-4 w-4 text-blue-500 animate-spin" />
                          )}
                          <span className="truncate">{order.invoice}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={onClose}
                className={`mt-4 px-4 py-2 rounded-lg text-white ${
                  isTimeout
                    ? "bg-orange-500 hover:bg-orange-600"
                    : "bg-red-500 hover:bg-red-600"
                }`}
              >
                Close
              </button>
            </div>
          ) : noOrdersMessage ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Info className="h-16 w-16 text-amber-500 mb-4" />
              <p className="text-lg font-semibold text-amber-600 mb-2">
                No Orders to Process
              </p>
              <p className="text-gray-600 text-center max-w-md">{noOrdersMessage}</p>
              <button
                onClick={onClose}
                className="mt-4 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg"
              >
                Close
              </button>
            </div>
          ) : isComplete ? (
            <div className="flex flex-col items-center justify-center py-12">
              <CheckCircle className="h-16 w-16 text-green-500 mb-4" />
              <p className="text-xl font-semibold text-gray-800 mb-2 text-center">
                {summary
                  ? summary.failed === 0 && summary.skipped === 0
                    ? `✅ All ${summary.total} orders sent successfully!`
                    : summary.failed > 0
                    ? `⚠️ ${summary.failed} order${summary.failed > 1 ? "s" : ""} failed, ${summary.success} succeeded`
                    : `⏭️ ${summary.skipped} order${summary.skipped > 1 ? "s" : ""} skipped, ${summary.success} sent`
                  : `✅ All orders processed! Check toast for details.`}
              </p>
              <p className="text-sm text-gray-500">Close to continue</p>

              {failureGroups.length > 0 && (
                <div className="mt-6 w-full max-w-xl rounded-lg border border-red-200 bg-red-50 p-4">
                  <p className="text-sm font-semibold text-red-800 mb-2">Why orders failed</p>
                  <ul className="space-y-2 text-sm text-red-900">
                    {failureGroups.map((g) => (
                      <li key={g.reason} className="flex gap-3">
                        <span className="shrink-0 font-semibold">{g.count}×</span>
                        <span className="break-words">{g.reason}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs text-red-700">
                    Use &quot;Retry failed&quot; on the orders page to send only these orders again.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Current Progress */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-blue-800">
                    {currentInvoice ? (
                      <>
                        📤 [{progressPercent}%] Sending order {current}/{total}
                        <br />
                        <span className="text-xs text-blue-600">
                          Invoice: {currentInvoice}
                        </span>
                      </>
                    ) : (
                      "⏳ Initializing..."
                    )}
                  </span>
                  <span className="text-2xl font-bold text-blue-600">
                    {progressPercent}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-blue-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Recent Orders */}
              {recentOrders.length > 0 && (
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-gray-700">
                    Recent Activity
                  </h4>
                  <div className="space-y-2 max-h-48 overflow-y-auto">
                    {recentOrders.map((order) => (
                      <div
                        key={`${order.invoice}-${order.index}`}
                        className="flex items-center gap-3 p-3 rounded-lg border bg-gray-50"
                      >
                        {order.status === "success" ? (
                          <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                        ) : order.status === "failed" ? (
                          <XCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                        ) : (
                          <Loader2 className="h-5 w-5 text-blue-500 flex-shrink-0 animate-spin" />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {order.invoice}
                          </p>
                          {order.trackingCode && (
                            <p className="text-xs text-green-600">
                              ✓ {order.trackingCode}
                            </p>
                          )}
                          {order.error && (
                            <p className="text-xs text-red-600">{order.error}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Stats */}
              <div className="flex justify-center gap-8 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <span className="text-gray-600">Success</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <span className="text-gray-600">Failed</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-blue-500" />
                  <span className="text-gray-600">Processing</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Alternative component for fallback when SSE is not available
export function SteadfastProgressDialogFallback({
  isOpen,
  progress,
  total,
  currentInvoice,
}: {
  isOpen: boolean;
  progress: number;
  total: number;
  currentInvoice?: string;
}) {
  if (!isOpen) return null;

  const progressPercent = total > 0 ? Math.round((progress / total) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6">
        <div className="flex items-center gap-4 mb-4">
          <Loader2 className="h-8 w-8 text-orange-500 animate-spin" />
          <div>
            <h3 className="font-semibold text-lg">Sending to Steadfast</h3>
            <p className="text-sm text-gray-600">
              Processing orders... {progressPercent}%
            </p>
          </div>
        </div>

        {currentInvoice && (
          <p className="text-sm text-gray-600 mb-3">
            Current: {currentInvoice}
          </p>
        )}

        <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
          <div
            className="bg-orange-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <p className="text-xs text-gray-500 text-center">
          {progress} / {total} orders
        </p>
      </div>
    </div>
  );
}
