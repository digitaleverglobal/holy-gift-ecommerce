"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Pagination from "@/components/Shared/Pagination";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { toast } from "sonner";
import { Eye, Printer, FileDown, ChevronsUpDown } from "lucide-react";
import { formatCurrency, getMonthName } from "../lib/utils";
import * as XLSX from "xlsx";
import { Skeleton } from "@/components/ui/skeleton";
import { Admin, MonthlyReport } from "../types/agent.types";

const ALL_AGENTS_VALUE = "__all__";
const REPORTS_PAGE_SIZE_OPTIONS = [10, 20, 50];
const months = Array.from({ length: 12 }, (_, i) => i + 1);
const years = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i);

export default function AgentIncentiveReports() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentPage = Math.max(1, Number(searchParams?.get("page") || 1));
  const pageSize = Math.min(
    50,
    Math.max(10, Number(searchParams?.get("limit") || 10)),
  );
  const effectivePageSize = REPORTS_PAGE_SIZE_OPTIONS.includes(pageSize)
    ? pageSize
    : 10;

  const [agents, setAgents] = useState<Admin[]>([]);
  const [reports, setReports] = useState<MonthlyReport[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<string>(ALL_AGENTS_VALUE);
  const [selectedMonth, setSelectedMonth] = useState<number>(
    new Date().getMonth() + 1,
  );
  const [selectedYear, setSelectedYear] = useState<number>(
    new Date().getFullYear(),
  );
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewReport, setViewReport] = useState<MonthlyReport | null>(null);
  const [viewAgent, setViewAgent] = useState<Admin | null>(null);
  const [agentComboOpen, setAgentComboOpen] = useState(false);
  const [agentSearch, setAgentSearch] = useState("");

  const fetchAgents = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/admins?limit=100");
      const response = await res.json();
      if (
        response.success &&
        response.data &&
        Array.isArray(response.data.users)
      ) {
        setAgents(response.data.users);
      } else {
        setAgents([]);
      }
    } catch (error) {
      console.error("Error fetching agents:", error);
      setAgents([]);
    }
  }, []);

  const fetchReportsForMonth = useCallback(
    async (month: number, year: number) => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/admin/agent-incentive/reports?type=all&month=${month}&year=${year}`,
        );
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          setReports(data.data);
        } else {
          setReports([]);
        }
      } catch (error) {
        console.error("Error fetching reports:", error);
        setReports([]);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  useEffect(() => {
    fetchReportsForMonth(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear, fetchReportsForMonth]);

  const getReportForAgent = (agentId: string): MonthlyReport | null => {
    return (
      reports.find((r) => {
        const aid =
          typeof r.admin_id === "object" && r.admin_id
            ? (r.admin_id as { _id: string })._id
            : r.admin_id;
        return String(aid) === String(agentId);
      }) || null
    );
  };

  const tableRows = agents.map((agent) => ({
    agent,
    report: getReportForAgent(agent._id),
  }));

  const reportsTotalPages = Math.max(
    1,
    Math.ceil(tableRows.length / effectivePageSize),
  );
  const reportsPagination = useMemo(
    () => ({
      page: Math.min(currentPage, reportsTotalPages),
      limit: effectivePageSize,
      total: tableRows.length,
      totalPages: reportsTotalPages,
    }),
    [currentPage, tableRows.length, reportsTotalPages, effectivePageSize],
  );
  const paginatedTableRows = useMemo(() => {
    const page = reportsPagination.page;
    const start = (page - 1) * effectivePageSize;
    return tableRows.slice(start, start + effectivePageSize);
  }, [tableRows, reportsPagination.page, effectivePageSize]);

  const updateReportsQuery = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams?.toString() || "");
      if (key === "page") {
        if (value === "1") params.delete("page");
        else params.set("page", value);
      } else if (key === "limit") {
        params.set("limit", value);
        params.delete("page");
      }
      const q = params.toString();
      router.push(
        q
          ? `/admin/agent-incentive/reports?${q}`
          : "/admin/agent-incentive/reports",
        {
          scroll: false,
        },
      );
    },
    [router, searchParams],
  );

  const filteredAgentsForCombo = useMemo(() => {
    if (!agentSearch.trim()) return agents;
    const q = agentSearch.toLowerCase();
    return agents.filter(
      (a) =>
        a.name?.toLowerCase().includes(q) || a.email?.toLowerCase().includes(q),
    );
  }, [agents, agentSearch]);

  const selectedAgentLabel =
    selectedAgent === ALL_AGENTS_VALUE
      ? "All Agents"
      : (agents.find((a) => a._id === selectedAgent)?.name ?? "Select agent");

  const totalOrdersForReport = (report: MonthlyReport | null) => {
    if (!report) return null;
    const cs = report.cs_metrics?.total_sales ?? 0;
    const ts = report.ts_metrics?.total_sales ?? 0;
    return cs + ts;
  };

  const handleGenerateReport = async () => {
    if (!selectedMonth || !selectedYear) {
      toast.error("Please select month and year");
      return;
    }
    setGenerating(true);
    try {
      if (selectedAgent === ALL_AGENTS_VALUE) {
        const res = await fetch("/api/admin/agent-incentive/reports", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            month: selectedMonth,
            year: selectedYear,
            bulk: true,
          }),
        });
        const data = await res.json();
        if (data.success) {
          toast.success(
            `Generated ${Array.isArray(data.data) ? data.data.length : 0} reports`,
          );
          await fetchReportsForMonth(selectedMonth, selectedYear);
        } else {
          toast.error(data.error || "Failed to generate reports");
        }
      } else {
        const res = await fetch("/api/admin/agent-incentive/reports", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            admin_id: selectedAgent,
            month: selectedMonth,
            year: selectedYear,
          }),
        });
        const data = await res.json();
        if (data.success) {
          toast.success("Report generated successfully");
          await fetchReportsForMonth(selectedMonth, selectedYear);
        } else {
          toast.error(data.error || "Failed to generate report");
        }
      }
    } catch (error) {
      toast.error("Error generating report");
      console.error(error);
    } finally {
      setGenerating(false);
    }
  };

  const openViewDialog = (agent: Admin, report: MonthlyReport | null) => {
    setViewAgent(agent);
    setViewReport(report);
    setViewDialogOpen(true);
  };

  const fullBasicSalary = (agent: Admin, report: MonthlyReport | null) =>
    agent.basic_salary ?? report?.basic_salary ?? 0;
  const fullGrossPay = (agent: Admin, report: MonthlyReport | null) =>
    report != null
      ? fullBasicSalary(agent, report) + (report.total_incentive ?? 0)
      : 0;

  const buildPrintHtml = (agent: Admin, report: MonthlyReport) => {
    const basic = fullBasicSalary(agent, report);
    const gross = fullGrossPay(agent, report);
    return `
      <h1>Incentive Report — ${agent.name}</h1>
      <p class="meta">${getMonthName(report.month)} ${report.year}</p>
      <table>
        <tr><td>CS Days</td><td>${report.cs_days_worked}</td></tr>
        <tr><td>TS Days</td><td>${report.ts_days_worked}</td></tr>
        <tr><td>Basic Salary</td><td>${formatCurrency(basic)}</td></tr>
        <tr><td>Net Incentive</td><td>${formatCurrency(report.total_incentive)}</td></tr>
        <tr><td class="total">Gross Pay</td><td class="total">${formatCurrency(gross)}</td></tr>
      </table>
      <div class="section">
        <h2>CS Metrics</h2>
        <table>
          <tr><td>Sales / Revenue / Net Incentive</td><td>${report.cs_metrics.total_sales} / ${formatCurrency(report.cs_metrics.total_revenue)} / ${formatCurrency(report.cs_metrics.net_incentive)}</td></tr>
        </table>
      </div>
      <div class="section">
        <h2>TS Metrics</h2>
        <table>
          <tr><td>Sales / Revenue / Shipping Ded. / Total TS Salary</td><td>${report.ts_metrics.total_sales} / ${formatCurrency(report.ts_metrics.total_revenue)} / -${formatCurrency(report.ts_metrics.shipping_deduction)} / ${formatCurrency(report.ts_metrics.total_salary_with_incentive)}</td></tr>
        </table>
      </div>
    `;
  };

  const handlePrint = (agent: Admin, report: MonthlyReport | null) => {
    if (!report) {
      toast.error("No report to print for this period");
      return;
    }
    const win = window.open("", "_blank");
    if (!win) {
      toast.error("Please allow popups to print");
      return;
    }
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head><title>Incentive Report - ${agent.name}</title>
        <style>
          body { font-family: system-ui, sans-serif; padding: 24px; color: #111; }
          h1 { font-size: 1.25rem; margin-bottom: 8px; }
          .meta { color: #666; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; margin: 16px 0; }
          th, td { border: 1px solid #ddd; padding: 8px 12px; text-align: left; }
          th { background: #f5f5f5; }
          .section { margin-top: 24px; }
          .section h2 { font-size: 1rem; margin-bottom: 8px; }
          .total { font-weight: bold; font-size: 1.1rem; margin-top: 12px; }
        </style>
        </head>
        <body>${buildPrintHtml(agent, report)}</body>
      </html>
    `);
    win.document.close();
    win.focus();
    win.print();
    win.close();
  };

  const exportToXlsx = () => {
    const data = tableRows.map(({ agent, report }) => ({
      Agent: agent.name,
      Email: agent.email ?? "",
      Orders: totalOrdersForReport(report) ?? "-",
      "CS Days": report?.cs_days_worked ?? "-",
      "TS Days": report?.ts_days_worked ?? "-",
      "Basic Salary": fullBasicSalary(agent, report),
      "Net Incentive": report?.total_incentive ?? 0,
      "Gross Pay": fullGrossPay(agent, report),
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(
      wb,
      ws,
      `Reports ${getMonthName(selectedMonth)} ${selectedYear}`,
    );
    XLSX.writeFile(
      wb,
      `agent_incentive_reports_${selectedYear}_${selectedMonth}.xlsx`,
    );
    toast.success("Exported to XLSX");
  };

  const hasReportsToExport = tableRows.some((r) => r.report != null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Agent Incentive Reports
        </h1>
        <p className="text-gray-600 mt-1 text-sm">
          View and generate monthly incentive reports. Default table shows
          current month for all agents.
        </p>
      </div>

      <Card className=" bg-gradient-to-br from-emerald-50 to-white">
        <CardHeader>
          <CardTitle className="text-lg">Filters &amp; Generate</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Agent</Label>
              <Popover open={agentComboOpen} onOpenChange={setAgentComboOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={agentComboOpen}
                    className="w-full justify-between font-normal"
                  >
                    <span className="truncate">{selectedAgentLabel}</span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[var(--radix-popover-trigger-width)] p-0"
                  align="start"
                >
                  <Command shouldFilter={false}>
                    <CommandInput
                      placeholder="Search agent..."
                      value={agentSearch}
                      onValueChange={setAgentSearch}
                    />
                    <CommandList>
                      <CommandEmpty>No agent found.</CommandEmpty>
                      <CommandGroup>
                        <CommandItem
                          value={ALL_AGENTS_VALUE}
                          onSelect={() => {
                            setSelectedAgent(ALL_AGENTS_VALUE);
                            setAgentComboOpen(false);
                            setAgentSearch("");
                          }}
                        >
                          All Agents
                        </CommandItem>
                        {filteredAgentsForCombo.map((a) => (
                          <CommandItem
                            key={a._id}
                            value={a._id}
                            onSelect={() => {
                              setSelectedAgent(a._id);
                              setAgentComboOpen(false);
                              setAgentSearch("");
                            }}
                          >
                            <div className="flex flex-col">
                              <span>{a.name}</span>
                              {a.email && (
                                <span className="text-xs text-muted-foreground">
                                  {a.email}
                                </span>
                              )}
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label>Month</Label>
              <Select
                value={String(selectedMonth)}
                onValueChange={(v) => setSelectedMonth(Number(v))}
              >
                <SelectTrigger className="w-full bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {months.map((m) => (
                    <SelectItem key={m} value={String(m)}>
                      {getMonthName(m)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Year</Label>
              <Select
                value={String(selectedYear)}
                onValueChange={(v) => setSelectedYear(Number(v))}
              >
                <SelectTrigger className="w-full bg-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => (
                    <SelectItem key={y} value={String(y)}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 gap-2 items-end">
              <Button
                onClick={handleGenerateReport}
                disabled={generating || loading}
              >
                {generating ? (
                  <Skeleton className="h-4 w-4 rounded mr-2 shrink-0" />
                ) : null}
                Generate Report
              </Button>
              {hasReportsToExport && (
                <Button
                  variant="outline"
                  onClick={exportToXlsx}
                  title="Export to XLSX"
                >
                  <FileDown className=" h-4 w-4" />
                  Export XLSX
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className=" bg-gradient-to-br from-emerald-50 to-white gap-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">
            {getMonthName(selectedMonth)} {selectedYear} — Agent summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="overflow-x-auto -mx-4 sm:mx-0">
              <Table className="min-w-[720px]">
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="min-w-[180px]">
                      <Skeleton className="h-4 w-16" />
                    </TableHead>
                    <TableHead className="text-right">
                      <Skeleton className="h-4 w-12 ml-auto" />
                    </TableHead>
                    <TableHead className="text-right">
                      <Skeleton className="h-4 w-14 ml-auto" />
                    </TableHead>
                    <TableHead className="text-right">
                      <Skeleton className="h-4 w-14 ml-auto" />
                    </TableHead>
                    <TableHead className="text-right">
                      <Skeleton className="h-4 w-20 ml-auto" />
                    </TableHead>
                    <TableHead className="text-right">
                      <Skeleton className="h-4 w-20 ml-auto" />
                    </TableHead>
                    <TableHead className="text-right">
                      <Skeleton className="h-4 w-16 ml-auto" />
                    </TableHead>
                    <TableHead className="w-[100px]">
                      <Skeleton className="h-4 w-14" />
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell className="min-w-[180px]">
                        <div className="flex flex-col gap-1">
                          <Skeleton className="h-4 w-28" />
                          <Skeleton className="h-3 w-36" />
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="h-4 w-8 ml-auto" />
                      </TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="h-4 w-6 ml-auto" />
                      </TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="h-4 w-6 ml-auto" />
                      </TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="h-4 w-16 ml-auto" />
                      </TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="h-4 w-12 ml-auto" />
                      </TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="h-4 w-14 ml-auto" />
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Skeleton className="h-8 w-8 rounded" />
                          <Skeleton className="h-8 w-8 rounded" />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : tableRows.length === 0 ? (
            <p className="text-muted-foreground py-8 text-center">
              No agents found. Assign agent roles in Settings.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto -mx-4 sm:mx-0">
                <Table className="min-w-[720px]">
                  <TableHeader className="bg-yellow-50">
                    <TableRow>
                      <TableHead className="min-w-[180px]">Agent</TableHead>
                      <TableHead className="text-right whitespace-nowrap">
                        Orders
                      </TableHead>
                      <TableHead className="text-right whitespace-nowrap">
                        CS Days
                      </TableHead>
                      <TableHead className="text-right whitespace-nowrap">
                        TS Days
                      </TableHead>
                      <TableHead className="text-right whitespace-nowrap">
                        Basic Salary
                      </TableHead>
                      <TableHead className="text-right whitespace-nowrap">
                        Net Incentive
                      </TableHead>
                      <TableHead className="text-right whitespace-nowrap">
                        Gross Pay
                      </TableHead>
                      <TableHead className="w-[100px] whitespace-nowrap">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedTableRows.map(({ agent, report }) => (
                      <TableRow key={agent._id}>
                        <TableCell className="min-w-[180px]">
                          <div className="flex flex-col">
                            <span className="font-medium">{agent.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {agent.email ?? "—"}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          {totalOrdersForReport(report) != null
                            ? totalOrdersForReport(report)
                            : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          {report != null ? report.cs_days_worked : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          {report != null ? report.ts_days_worked : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          {report != null
                            ? formatCurrency(fullBasicSalary(agent, report))
                            : "—"}
                        </TableCell>
                        <TableCell className="text-right">
                          {report != null
                            ? formatCurrency(report.total_incentive)
                            : "—"}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {report != null
                            ? formatCurrency(fullGrossPay(agent, report))
                            : "—"}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openViewDialog(agent, report)}
                              title="View details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handlePrint(agent, report)}
                              title="Print / PDF"
                            >
                              <Printer className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <Label className="text-sm text-muted-foreground whitespace-nowrap">
                    Rows per page
                  </Label>
                  <Select
                    value={String(effectivePageSize)}
                    onValueChange={(v) => updateReportsQuery("limit", v)}
                  >
                    <SelectTrigger className="w-[70px] h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {REPORTS_PAGE_SIZE_OPTIONS.map((n) => (
                        <SelectItem key={n} value={String(n)}>
                          {n}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Pagination
                  pagination={reportsPagination}
                  currentPage={reportsPagination.page}
                  updateQuery={updateReportsQuery}
                />
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {viewAgent?.name ?? "Agent"} — {getMonthName(selectedMonth)}{" "}
              {selectedYear}
            </DialogTitle>
          </DialogHeader>
          {viewAgent && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                <span>Email</span>
                <span>{viewAgent.email ?? "—"}</span>
              </div>
              {viewReport ? (
                <>
                  <div className="border-t pt-4 space-y-3">
                    <div className="flex justify-between">
                      <span>CS Days</span>
                      <span className="font-medium">
                        {viewReport.cs_days_worked}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>TS Days</span>
                      <span className="font-medium">
                        {viewReport.ts_days_worked}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Basic Salary</span>
                      <span>
                        {formatCurrency(fullBasicSalary(viewAgent, viewReport))}
                      </span>
                    </div>
                  </div>
                  {viewReport.cs_days_worked > 0 && (
                    <div className="rounded-lg border p-3 bg-muted/30">
                      <p className="font-medium mb-3">CS (Customer Service)</p>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between text-muted-foreground">
                          <span>Total Orders</span>
                          <span className="font-medium text-foreground">
                            {viewReport.cs_metrics.total_sales}
                          </span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>Total Revenue (excl. shipping)</span>
                          <span className="font-medium text-foreground">
                            {formatCurrency(
                              viewReport.cs_metrics.total_revenue,
                            )}
                          </span>
                        </div>
                        <div className="border-t pt-2 mt-2">
                          <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>💰 Incentive Earned</span>
                            <span className="text-green-600 font-medium">
                              +
                              {formatCurrency(
                                viewReport.cs_metrics.incentive_amount,
                              )}
                            </span>
                          </div>
                          {viewReport.cs_metrics.shipping_deduction > 0 && (
                            <div className="flex justify-between text-xs text-muted-foreground mb-1">
                              <span>
                                🚚 Shipping Deduction (
                                {viewReport.cs_metrics.total_returns} returned
                                orders)
                              </span>
                              <span className="text-red-600 font-medium">
                                -
                                {formatCurrency(
                                  viewReport.cs_metrics.shipping_deduction,
                                )}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>
                              📦 Return Penalty (
                              {viewReport.cs_metrics.total_returns} orders,{" "}
                              {viewReport.cs_metrics.return_percentage?.toFixed(
                                1,
                              )}
                              %)
                            </span>
                            {viewReport.cs_metrics.penalty_amount > 0 ? (
                              <span className="text-red-600 font-medium">
                                -
                                {formatCurrency(
                                  viewReport.cs_metrics.penalty_amount,
                                )}
                              </span>
                            ) : (
                              <span className="text-green-600 font-medium">
                                ৳0
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="border-t pt-2 flex justify-between font-semibold">
                          <span>Net CS Incentive</span>
                          <span className="text-green-600">
                            {formatCurrency(
                              viewReport.cs_metrics.net_incentive,
                            )}
                          </span>
                        </div>
                        {viewReport.cs_metrics.breakdown &&
                          viewReport.cs_metrics.breakdown.length > 0 && (
                            <details className="border-t pt-2 mt-2">
                              <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground mb-2">
                                📊 View Calculation Breakdown
                              </summary>
                              <div className="space-y-1.5 pl-2 mt-2 text-xs">
                                {viewReport.cs_metrics.breakdown.map(
                                  (step, idx) => (
                                    <div
                                      key={idx}
                                      className="flex justify-between items-start gap-2 py-1 border-b border-dashed last:border-0"
                                    >
                                      <div className="flex-1">
                                        <div className="font-medium text-foreground">
                                          {step.step}. {step.description}
                                        </div>
                                        {step.calculation && (
                                          <div className="text-muted-foreground/80 mt-0.5">
                                            {step.calculation}
                                          </div>
                                        )}
                                      </div>
                                      <div className="font-mono text-right whitespace-nowrap font-medium">
                                        {typeof step.result === "number"
                                          ? step.result
                                          : step.result}
                                      </div>
                                    </div>
                                  ),
                                )}
                              </div>
                            </details>
                          )}
                      </div>
                    </div>
                  )}
                  {viewReport.ts_days_worked > 0 && (
                    <div className="rounded-lg border p-3 bg-muted/30">
                      <p className="font-medium mb-3">TS (Tele Sales)</p>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between text-muted-foreground">
                          <span>Total Orders</span>
                          <span className="font-medium text-foreground">
                            {viewReport.ts_metrics.total_sales}
                          </span>
                        </div>
                        <div className="flex justify-between text-muted-foreground">
                          <span>Total Revenue (excl. shipping)</span>
                          <span className="font-medium text-foreground">
                            {formatCurrency(
                              viewReport.ts_metrics.total_revenue,
                            )}
                          </span>
                        </div>
                        <div className="border-t pt-2 mt-2">
                          <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>💰 Incentive Earned</span>
                            <span className="text-green-600 font-medium">
                              +
                              {formatCurrency(
                                viewReport.ts_metrics.incentive_amount,
                              )}
                            </span>
                          </div>
                          {viewReport.ts_metrics.shipping_deduction > 0 && (
                            <div className="flex justify-between text-xs text-muted-foreground mb-1">
                              <span>
                                🚚 Shipping Deduction (
                                {viewReport.ts_metrics.total_returns} returned
                                orders)
                              </span>
                              <span className="text-red-600 font-medium">
                                -
                                {formatCurrency(
                                  viewReport.ts_metrics.shipping_deduction,
                                )}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between text-xs text-muted-foreground mb-1">
                            <span>
                              📦 Return Penalty (
                              {viewReport.ts_metrics.total_returns} orders,{" "}
                              {viewReport.ts_metrics.return_percentage?.toFixed(
                                1,
                              )}
                              %)
                            </span>
                            {viewReport.ts_metrics.penalty_amount > 0 ? (
                              <span className="text-red-600 font-medium">
                                -
                                {formatCurrency(
                                  viewReport.ts_metrics.penalty_amount,
                                )}
                              </span>
                            ) : (
                              <span className="text-green-600 font-medium">
                                ৳0
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="border-t pt-2 flex justify-between font-semibold">
                          <span>Basic Salary + Net TS Incentive</span>
                          <span className="text-green-600">
                            {formatCurrency(
                              viewReport.ts_metrics.total_salary_with_incentive,
                            )}
                          </span>
                        </div>
                        {viewReport.ts_metrics.breakdown &&
                          viewReport.ts_metrics.breakdown.length > 0 && (
                            <details className="border-t pt-2 mt-2">
                              <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground mb-2">
                                📊 View Calculation Breakdown
                              </summary>
                              <div className="space-y-1.5 pl-2 mt-2 text-xs">
                                {viewReport.ts_metrics.breakdown.map(
                                  (step, idx) => (
                                    <div
                                      key={idx}
                                      className="flex justify-between items-start gap-2 py-1 border-b border-dashed last:border-0"
                                    >
                                      <div className="flex-1">
                                        <div className="font-medium text-foreground">
                                          {step.step}. {step.description}
                                        </div>
                                        {step.calculation && (
                                          <div className="text-muted-foreground/80 mt-0.5">
                                            {step.calculation}
                                          </div>
                                        )}
                                      </div>
                                      <div className="font-mono text-right whitespace-nowrap font-medium">
                                        {typeof step.result === "number"
                                          ? step.result
                                          : step.result}
                                      </div>
                                    </div>
                                  ),
                                )}
                              </div>
                            </details>
                          )}
                      </div>
                    </div>
                  )}
                  <div className="border-t pt-4 flex justify-between items-center">
                    <span className="font-semibold">Gross Pay</span>
                    <span className="text-lg font-bold">
                      {formatCurrency(fullGrossPay(viewAgent, viewReport))}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => {
                      setViewDialogOpen(false);
                      handlePrint(viewAgent, viewReport);
                    }}
                  >
                    <Printer className="mr-2 h-4 w-4" />
                    Print / Save as PDF
                  </Button>
                </>
              ) : (
                <p className="text-muted-foreground py-4">
                  No report for this period. Use Generate Report above.
                </p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
