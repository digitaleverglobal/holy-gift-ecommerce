"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Eye, Printer, Trash2 } from "lucide-react";
import { formatCurrency } from "../lib/utils";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import type { ManualIncentiveHistoryItem } from "../types/agent.types";
import { cn } from "@/lib/utils";
import { DataTable } from "@/components/ui/data-table";
import { ColumnDef } from "@tanstack/react-table";

export default function ManualIncentiveHistory() {
  const router = useRouter();
  const [items, setItems] = useState<ManualIncentiveHistoryItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const limit = 20;

  // Detail dialog
  const [viewItem, setViewItem] = useState<ManualIncentiveHistoryItem | null>(
    null,
  );
  const [viewOpen, setViewOpen] = useState(false);

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/admin/agent-incentive/manual-incentive?page=${page}&limit=${limit}`,
      );
      const data = await res.json();
      if (data.success) {
        setItems(data.data.items);
        setTotal(data.data.total);
      }
    } catch {
      toast.error("Failed to load history");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(
        `/api/admin/agent-incentive/manual-incentive?id=${id}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (data.success) {
        toast.success("Deleted successfully");
        fetchHistory();
      } else {
        toast.error(data.error || "Failed to delete");
      }
    } catch {
      toast.error("Error deleting record");
    }
  };

  const handlePrint = (item: ManualIncentiveHistoryItem) => {
    const agentName =
      typeof item.admin_id === "object" ? item.admin_id.name : "Agent";
    const dateLabel = `${format(new Date(item.date_from), "MMM dd, yyyy")} — ${format(new Date(item.date_to), "MMM dd, yyyy")}`;

    // Build per-entry sections
    const entrySections = (item.entries || [])
      .map((entry, idx) => {
        const entryDateLabel = `${format(new Date(entry.date_from), "MMM dd, yyyy")} — ${format(new Date(entry.date_to), "MMM dd, yyyy")}`;
        const breakdownRows = entry.calculated_result.breakdown
          .map(
            (b) => `
          <tr>
            <td style="padding:5px 8px;border-bottom:1px solid #eee;color:#555;font-size:12px;">${b.step}. ${b.description}</td>
            <td style="padding:5px 8px;border-bottom:1px solid #eee;color:#666;font-size:11px;">${b.calculation || ""}</td>
            <td style="padding:5px 8px;border-bottom:1px solid #eee;font-weight:500;text-align:right;font-size:12px;">${b.result}</td>
          </tr>`,
          )
          .join("");

        return `
        <div style="margin-bottom:20px;border:1px solid #e0e0e0;border-radius:8px;padding:14px;">
          <h3 style="font-size:0.95rem;margin:0 0 4px;">Entry ${idx + 1}: ${entry.config_snapshot.config_name} (${entry.config_snapshot.agent_type})</h3>
          <p style="color:#666;font-size:0.8rem;margin:0 0 10px;">${entryDateLabel} &bull; Orders: ${entry.manual_data.total_orders} &bull; Sales: ৳${entry.manual_data.total_sales_amount.toLocaleString()} &bull; Returns: ${entry.manual_data.return_count}</p>
          <table style="width:100%;border-collapse:collapse;"><thead><tr>
            <th style="background:#f8f8f8;padding:6px 8px;text-align:left;font-size:0.75rem;text-transform:uppercase;color:#888;border-bottom:2px solid #e0e0e0">Step</th>
            <th style="background:#f8f8f8;padding:6px 8px;text-align:left;font-size:0.75rem;text-transform:uppercase;color:#888;border-bottom:2px solid #e0e0e0">Calculation</th>
            <th style="background:#f8f8f8;padding:6px 8px;text-align:right;font-size:0.75rem;text-transform:uppercase;color:#888;border-bottom:2px solid #e0e0e0">Result</th>
          </tr></thead><tbody>${breakdownRows}</tbody></table>
          <div style="text-align:right;margin-top:6px;font-weight:600;font-size:0.9rem;">Net Incentive: ${formatCurrency(entry.calculated_result.net_incentive)}</div>
        </div>`;
      })
      .join("");

    const summary = item.summary;

    const win = window.open("", "_blank");
    if (!win) {
      toast.error("Please allow popups to print");
      return;
    }
    win.document.write(`<!DOCTYPE html><html><head>
      <title>Manual Incentive - ${agentName}</title>
      <style>
        body{font-family:system-ui,sans-serif;padding:32px;color:#111;max-width:850px;margin:0 auto}
        h1{font-size:1.3rem;margin-bottom:4px}
        .meta{color:#666;font-size:0.85rem;margin-bottom:20px}
        .summary{background:#f0fdf4;border:1px solid #bbf7d0;border-radius:8px;padding:16px;margin-top:20px}
        .summary h3{margin:0 0 12px;font-size:1rem}
        .summary-row{display:flex;justify-content:space-between;padding:4px 0;font-size:0.9rem}
        .summary-row.total{border-top:2px solid #16a34a;padding-top:8px;margin-top:8px;font-size:1.1rem;font-weight:700}
      </style>
    </head><body>
      <h1>Manual Incentive Report</h1>
      <p class="meta">${agentName} &bull; ${dateLabel} &bull; ${item.entries?.length || 0} config(s) &bull; Basic Salary: ${formatCurrency(item.basic_salary)}</p>
      ${entrySections}
      <div class="summary">
        <h3>Combined Summary</h3>
        <div class="summary-row"><span>Total Incentive Earned</span><span>${formatCurrency(summary.total_incentive_earned)}</span></div>
        <div class="summary-row"><span>Total Penalty</span><span>-${formatCurrency(summary.total_penalty)}</span></div>
        <div class="summary-row"><span>Total Shipping Deduction</span><span>-${formatCurrency(summary.total_shipping_deduction)}</span></div>
        <div class="summary-row"><span>Total Net Incentive</span><span>${formatCurrency(summary.total_net_incentive)}</span></div>
        <div class="summary-row"><span>Basic Salary</span><span>${formatCurrency(item.basic_salary)}</span></div>
        <div class="summary-row total"><span>Gross Pay</span><span>${formatCurrency(summary.gross_pay)}</span></div>
      </div>
      ${item.note ? `<p style="margin-top:16px;color:#666;font-size:0.85rem"><strong>Note:</strong> ${item.note}</p>` : ""}
    </body></html>`);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  // ---------- DataTable columns ----------
  const columns = useMemo<ColumnDef<ManualIncentiveHistoryItem, unknown>[]>(
    () => [
      {
        accessorKey: "agent",
        header: "Agent",
        cell: ({ row }) => {
          const item = row.original;
          const name =
            typeof item.admin_id === "object" ? item.admin_id.name : "—";
          return <span className="font-medium">{name}</span>;
        },
      },
      {
        accessorKey: "configs",
        header: "Configs",
        cell: ({ row }) => {
          const item = row.original;
          const entries = item.entries || [];
          return (
            <div className="flex items-center gap-1 flex-wrap">
              {entries.map((e, idx) => (
                <span
                  key={idx}
                  className={cn(
                    "px-1.5 py-0.5 rounded text-xs font-medium",
                    e.config_snapshot.agent_type === "CS"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-purple-100 text-purple-700",
                  )}
                >
                  {e.config_snapshot.agent_type}
                </span>
              ))}
              {entries.length > 1 && (
                <span className="text-xs text-muted-foreground">
                  ({entries.length})
                </span>
              )}
            </div>
          );
        },
      },
      {
        accessorKey: "date_from",
        header: "Date Range",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <span className="text-sm">
              {format(new Date(item.date_from), "MMM dd")} —{" "}
              {format(new Date(item.date_to), "MMM dd, yyyy")}
            </span>
          );
        },
      },
      {
        accessorKey: "gross_pay",
        header: () => <div className="text-right">Gross Pay</div>,
        cell: ({ row }) => (
          <div className="text-right font-semibold">
            {formatCurrency(row.original.summary?.gross_pay || 0)}
          </div>
        ),
      },
      {
        accessorKey: "net_incentive",
        header: () => <div className="text-right">Net Incentive</div>,
        cell: ({ row }) => (
          <div className="text-right">
            {formatCurrency(row.original.summary?.total_net_incentive || 0)}
          </div>
        ),
      },
      {
        accessorKey: "createdAt",
        header: "Created",
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {format(new Date(row.original.createdAt), "MMM dd, yyyy")}
          </span>
        ),
      },
      {
        id: "actions",
        header: "Actions",
        enableHiding: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setViewItem(item);
                  setViewOpen(true);
                }}
                title="View details"
              >
                <Eye className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handlePrint(item)}
                title="Print"
              >
                <Printer className="h-4 w-4" />
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    title="Delete"
                    className="text-red-500 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete this record?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This action cannot be undone. The manual incentive record
                      will be permanently deleted.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => handleDelete(item._id)}
                      className="bg-red-600 hover:bg-red-700"
                    >
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          );
        },
      },
    ],
    [],
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">
            Manual Incentive History
          </h1>
          <p className="text-gray-500 text-sm">
            Previously saved manual incentive reports
          </p>
        </div>
      </div>

      <Card className=" gap-0 shadow-none ">
        <CardHeader className="pb-0">
          <CardTitle className="text-lg">Saved Reports ({total})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center">
              No manual incentive reports saved yet.
            </p>
          ) : (
            <DataTable columns={columns} data={items} />
          )}
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={viewOpen} onOpenChange={setViewOpen}>
        <DialogContent className="min-w-3xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manual Incentive Detail</DialogTitle>
          </DialogHeader>
          {viewItem && (
            <div className="space-y-4 text-sm">
              {/* Overview */}
              <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                <span>Agent</span>
                <span className="font-medium text-foreground">
                  {typeof viewItem.admin_id === "object"
                    ? viewItem.admin_id.name
                    : "—"}
                </span>
                <span>Date Range</span>
                <span className="font-medium text-foreground">
                  {format(new Date(viewItem.date_from), "MMM dd")} —{" "}
                  {format(new Date(viewItem.date_to), "MMM dd, yyyy")}
                </span>
                <span>Basic Salary</span>
                <span className="font-medium text-foreground">
                  {formatCurrency(viewItem.basic_salary)}
                </span>
                <span>Config Entries</span>
                <span className="font-medium text-foreground">
                  {viewItem.entries?.length || 0}
                </span>
              </div>

              {/* Per-entry breakdowns */}
              {(viewItem.entries || []).map((entry, idx) => (
                <div key={idx} className="border-t pt-3">
                  <p className="font-semibold mb-1 flex items-center gap-2">
                    <span>Entry {idx + 1}:</span>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded text-xs font-medium",
                        entry.config_snapshot.agent_type === "CS"
                          ? "bg-blue-100 text-blue-700"
                          : "bg-purple-100 text-purple-700",
                      )}
                    >
                      {entry.config_snapshot.agent_type}
                    </span>
                    <span>{entry.config_snapshot.config_name}</span>
                  </p>
                  <p className="text-xs text-muted-foreground mb-2">
                    {format(new Date(entry.date_from), "MMM dd")} —{" "}
                    {format(new Date(entry.date_to), "MMM dd, yyyy")} | Orders:{" "}
                    {entry.manual_data.total_orders} | Sales:{" "}
                    {formatCurrency(entry.manual_data.total_sales_amount)} |
                    Returns: {entry.manual_data.return_count}
                  </p>

                  {entry.calculated_result.breakdown.length > 0 && (
                    <div className="space-y-1 text-xs">
                      {entry.calculated_result.breakdown.map((b, bIdx) => (
                        <div
                          key={bIdx}
                          className="flex justify-between items-start gap-2 py-1 border-b border-dashed last:border-0"
                        >
                          <div className="flex-1">
                            <div className="font-medium">
                              {b.step}. {b.description}
                            </div>
                            {b.calculation && (
                              <div className="text-muted-foreground/80 mt-0.5">
                                {b.calculation}
                              </div>
                            )}
                          </div>
                          <div className="font-mono text-right whitespace-nowrap font-medium">
                            {b.result}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="text-right mt-1 pt-1 border-t text-xs font-semibold">
                    Net Incentive:{" "}
                    {formatCurrency(entry.calculated_result.net_incentive)}
                  </div>
                </div>
              ))}

              {/* Combined Summary */}
              <div className="border-t pt-3 space-y-2">
                <p className="font-semibold">Combined Summary</p>
                <div className="flex justify-between">
                  <span>Total Incentive Earned</span>
                  <span className="font-medium text-green-600">
                    +
                    {formatCurrency(
                      viewItem.summary?.total_incentive_earned || 0,
                    )}
                  </span>
                </div>
                {(viewItem.summary?.total_penalty || 0) > 0 && (
                  <div className="flex justify-between">
                    <span>Total Penalty</span>
                    <span className="font-medium text-red-600">
                      -{formatCurrency(viewItem.summary.total_penalty)}
                    </span>
                  </div>
                )}
                {(viewItem.summary?.total_shipping_deduction || 0) > 0 && (
                  <div className="flex justify-between">
                    <span>Total Shipping Deduction</span>
                    <span className="font-medium text-red-600">
                      -
                      {formatCurrency(
                        viewItem.summary.total_shipping_deduction,
                      )}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t pt-2">
                  <span>Total Net Incentive</span>
                  <span className="font-semibold">
                    {formatCurrency(viewItem.summary?.total_net_incentive || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Basic Salary</span>
                  <span>{formatCurrency(viewItem.basic_salary)}</span>
                </div>
                <div className="flex justify-between border-t pt-2 text-base">
                  <span className="font-bold">Gross Pay</span>
                  <span className="font-bold text-emerald-700">
                    {formatCurrency(viewItem.summary?.gross_pay || 0)}
                  </span>
                </div>
              </div>

              {viewItem.note && (
                <div className="border-t pt-3">
                  <p className="text-muted-foreground">
                    <strong>Note:</strong> {viewItem.note}
                  </p>
                </div>
              )}

              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setViewOpen(false);
                  handlePrint(viewItem);
                }}
              >
                <Printer className="mr-2 h-4 w-4" />
                Print / Save as PDF
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
