"use client";

import { useEffect, useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Phone,
  PhoneIncoming,
  PhoneOff,
  CheckCircle,
  XCircle,
  Clock,
  RefreshCw,
  Download,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import type { IVRStats, IVRCall } from "../types/ivr.types";

type CallStatusFilter = "all" | "answered" | "not_answered" | "failed" | "pending";

export function IVRDashboard() {
  const [stats, setStats] = useState<IVRStats | null>(null);
  const [callLogs, setCallLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<CallStatusFilter>("all");

  // Date range for call logs
  const [dateRange, setDateRange] = useState({
    from_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0],
    to_date: new Date().toISOString().split("T")[0],
  });

  // Filter call logs based on status filter
  const filteredCallLogs = useMemo(() => {
    if (statusFilter === "all") return callLogs;
    if (statusFilter === "answered") {
      return callLogs.filter(log => log.call_status === "answered");
    }
    if (statusFilter === "not_answered") {
      return callLogs.filter(log =>
        log.call_status === "no_answer" ||
        log.call_status === "busy" ||
        log.call_status === "failed"
      );
    }
    if (statusFilter === "failed") {
      return callLogs.filter(log =>
        log.call_status === "failed" || log.call_status === "busy"
      );
    }
    if (statusFilter === "pending") {
      return callLogs.filter(log =>
        !log.digit_pressed || log.digit_pressed === ""
      );
    }
    return callLogs;
  }, [callLogs, statusFilter]);

  useEffect(() => {
    fetchStats();
    fetchCallLogs();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch(
        `/api/admin/ivr/stats?from_date=${dateRange.from_date}&to_date=${dateRange.to_date}`
      );
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const fetchCallLogs = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        `/api/admin/ivr/call-logs?from_date=${dateRange.from_date}&to_date=${dateRange.to_date}`
      );
      const data = await response.json();
      if (data.success) {
        setCallLogs(data.data.calls || []);
      }
    } catch (error) {
      console.error("Error fetching call logs:", error);
      toast.error("Failed to fetch call logs");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSyncCallLogs = async () => {
    setIsSyncing(true);
    try {
      const response = await fetch(
        `/api/admin/ivr/call-logs?from_date=${dateRange.from_date}&to_date=${dateRange.to_date}`,
        { method: "GET" }
      );
      const data = await response.json();
      if (data.success) {
        setCallLogs(data.data.calls || []);
        await fetchStats();

        if (data.data.syncError) {
          toast.warning(
            `Loaded ${data.data.total} local calls. Sync warning: ${data.data.syncError}`
          );
        } else if (data.data.matched > 0) {
          toast.success(
            `Synced ${data.data.matched} call logs from IVR provider`
          );
        } else {
          toast.info("No new call logs from IVR provider");
        }
      } else {
        toast.error(data.error?.message || "Failed to sync call logs");
      }
    } catch (error) {
      toast.error("Failed to sync call logs");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleProcessResponses = async () => {
    setIsProcessing(true);
    try {
      const response = await fetch("/api/admin/ivr/process-responses", {
        method: "POST",
      });
      const data = await response.json();
      if (data.success) {
        await fetchStats();
        await fetchCallLogs();
        toast.success(
          `Processed ${data.processed} responses: ${data.confirmed} confirmed, ${data.cancelled} cancelled`
        );
      } else {
        toast.error(data.error?.message || "Failed to process responses");
      }
    } catch (error) {
      toast.error("Failed to process responses");
    } finally {
      setIsProcessing(false);
    }
  };

  const getCallStatusBadge = (status: string) => {
    const statusMap: Record<string, { label: string; variant: any }> = {
      answered: { label: "Answered", variant: "default" },
      no_answer: { label: "No Answer", variant: "secondary" },
      failed: { label: "Failed", variant: "destructive" },
      busy: { label: "Busy", variant: "outline" },
      initiated: { label: "Initiated", variant: "outline" },
    };

    const config = statusMap[status] || { label: status, variant: "secondary" };

    return (
      <Badge variant={config.variant} className="capitalize">
        {config.label}
      </Badge>
    );
  };

  const getDigitPressedBadge = (digit: string | undefined) => {
    if (!digit) {
      return <Badge variant="secondary">No Response</Badge>;
    }
    if (digit === "1") {
      return (
        <Badge variant="default" className="bg-green-600">
          Confirmed (1)
        </Badge>
      );
    }
    if (digit === "0") {
      return (
        <Badge variant="destructive" className="bg-red-600">
          Cancelled (0)
        </Badge>
      );
    }
    return <Badge variant="outline">Pressed {digit}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">IVR Dashboard</h2>
          <p className="text-muted-foreground">
            Monitor and manage automated voice call confirmations
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={fetchStats}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            variant="outline"
            onClick={handleSyncCallLogs}
            disabled={isSyncing}
          >
            <Download className={`h-4 w-4 mr-2 ${isSyncing ? "animate-bounce" : ""}`} />
            Sync Call Logs
          </Button>
          <Button
            onClick={handleProcessResponses}
            disabled={isProcessing}
            className="bg-green-600 hover:bg-green-700"
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            {isProcessing ? "Processing..." : "Process Responses"}
          </Button>
        </div>
      </div>

      {/* Date Filter */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-2">
              <Label htmlFor="from_date">From Date</Label>
              <Input
                id="from_date"
                type="date"
                value={dateRange.from_date}
                onChange={(e) =>
                  setDateRange({ ...dateRange, from_date: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="to_date">To Date</Label>
              <Input
                id="to_date"
                type="date"
                value={dateRange.to_date}
                onChange={(e) =>
                  setDateRange({ ...dateRange, to_date: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status_filter">
                <Filter className="h-3 w-5 inline mr-1" />
                Call Status
              </Label>
              <Select
                value={statusFilter}
                onValueChange={(value: CallStatusFilter) => setStatusFilter(value)}
              >
                <SelectTrigger id="status_filter" className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Calls</SelectItem>
                  <SelectItem value="answered">Answered</SelectItem>
                  <SelectItem value="not_answered">Not Answered</SelectItem>
                  <SelectItem value="failed">Failed/Busy</SelectItem>
                  <SelectItem value="pending">Pending Response</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button onClick={() => { fetchStats(); fetchCallLogs(); }}>
              Apply Filter
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Calls</CardTitle>
              <Phone className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total_calls}</div>
              <p className="text-xs text-muted-foreground">
                IVR calls sent
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Answered</CardTitle>
              <PhoneIncoming className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {stats.answered}
              </div>
              <p className="text-xs text-muted-foreground">
                {stats.total_calls > 0
                  ? `${((stats.answered / stats.total_calls) * 100).toFixed(1)}%`
                  : "0%"}
                {" "}
                answer rate
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Confirmed</CardTitle>
              <CheckCircle className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {stats.confirmed}
              </div>
              <p className="text-xs text-muted-foreground">
                Customers pressed 1
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Cancelled</CardTitle>
              <XCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {stats.cancelled}
              </div>
              <p className="text-xs text-muted-foreground">
                Customers pressed 0
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">No Answer</CardTitle>
              <PhoneOff className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-orange-600">
                {stats.no_answer}
              </div>
              <p className="text-xs text-muted-foreground">
                Calls not answered
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Failed</CardTitle>
              <XCircle className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {stats.failed}
              </div>
              <p className="text-xs text-muted-foreground">
                Failed or busy
              </p>
            </CardContent>
          </Card>

          <Card
            className={
              stats.pending_processing > 0 ? "border-yellow-500 bg-yellow-50" : ""
            }
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending</CardTitle>
              <Clock
                className={`h-4 w-4 ${stats.pending_processing > 0 ? "text-yellow-600" : "text-muted-foreground"}`}
              />
            </CardHeader>
            <CardContent>
              <div
                className={`text-2xl font-bold ${stats.pending_processing > 0 ? "text-yellow-600" : ""}`}
              >
                {stats.pending_processing}
              </div>
              <p className="text-xs text-muted-foreground">
                Awaiting processing
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Call Logs Table */}
      <Card>
        <CardHeader>
          <CardTitle>Call Logs</CardTitle>
          <CardDescription>
            {statusFilter !== "all"
              ? `Showing ${filteredCallLogs.length} filtered calls`
              : `Recent IVR calls and their status (${callLogs.length} total)`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading call logs...
            </div>
          ) : filteredCallLogs.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {statusFilter !== "all"
                ? `No call logs match the selected filter (${statusFilter.replace("_", " ")})`
                : "No call logs found for the selected date range"}
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Customer Phone</TableHead>
                    <TableHead>Call Status</TableHead>
                    <TableHead>Customer Response</TableHead>
                    <TableHead>Call Time</TableHead>
                    <TableHead>Processed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCallLogs.map((log) => (
                    <TableRow key={log.unique_id}>
                      <TableCell className="font-mono">
                        {log.order_id || "N/A"}
                      </TableCell>
                      <TableCell>{log.customer_phone || log.dst || "N/A"}</TableCell>
                      <TableCell>{getCallStatusBadge(log.call_status)}</TableCell>
                      <TableCell>{getDigitPressedBadge(log.digit_pressed)}</TableCell>
                      <TableCell>
                        {log.call_time
                          ? new Date(log.call_time).toLocaleString()
                          : "N/A"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={log.processed ? "default" : "secondary"}
                          className={
                            !log.processed && log.digit_pressed
                              ? "bg-yellow-500"
                              : ""
                          }
                        >
                          {log.processed ? "Yes" : "No"}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
