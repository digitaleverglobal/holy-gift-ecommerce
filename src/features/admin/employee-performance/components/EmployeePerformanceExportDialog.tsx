"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { DateRange } from "react-day-picker";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { CalendarIcon, Download, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useOrderStatuses } from "@/hooks/useOrderStatuses";
import { buildPerformanceExportRows } from "../lib/performanceExport";
import type {
  EmployeePerformance,
  ReportStatusColumn,
} from "../types/employee-performance.types";

type EmployeeMode = "all" | "only" | "except";

interface EmployeeOption {
  _id: string;
  name: string;
  email?: string;
  role?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Downloads the employee performance report for a date range. Orders count by
 * their order date (Bangladesh time), the same as the table's filter.
 */
export function EmployeePerformanceExportDialog({ open, onOpenChange }: Props) {
  const searchParams = useSearchParams();
  const { resolve } = useOrderStatuses();

  // Start from the date range the table is filtered to, if any
  const [dateRange, setDateRange] = useState<DateRange | undefined>(() => {
    const start = searchParams.get("startDate");
    const end = searchParams.get("endDate");
    return start && end ? { from: new Date(start), to: new Date(end) } : undefined;
  });
  const [mode, setMode] = useState<EmployeeMode>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    if (!open || employees.length) return;
    fetch("/api/admin/admins?all=true")
      .then((res) => res.json())
      .then((response) => {
        const users: EmployeeOption[] = response?.data?.users ?? [];
        // The report covers employees (role "admin") only
        setEmployees(users.filter((u) => !u.role || u.role === "admin"));
      })
      .catch(() => toast.error("Could not load the employee list"));
  }, [open, employees.length]);

  const visibleEmployees = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? employees.filter(
          (e) =>
            e.name?.toLowerCase().includes(q) ||
            e.email?.toLowerCase().includes(q),
        )
      : employees;
  }, [employees, search]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const handleDownload = async () => {
    if (!dateRange?.from || !dateRange?.to) {
      toast.error("Select a date range first");
      return;
    }
    if (mode !== "all" && selected.size === 0) {
      toast.error(
        mode === "only"
          ? "Select the employees to include"
          : "Select the employees to leave out",
      );
      return;
    }

    const startDate = format(dateRange.from, "yyyy-MM-dd");
    const endDate = format(dateRange.to, "yyyy-MM-dd");
    const query = new URLSearchParams({
      startDate,
      endDate,
      limit: "1000",
      sort: "name",
      order: "asc",
    });
    if (mode === "only") query.set("employeeIds", [...selected].join(","));
    if (mode === "except") query.set("excludeEmployeeIds", [...selected].join(","));

    setDownloading(true);
    try {
      const res = await fetch(`/api/admin/employee-performance?${query}`, {
        cache: "no-store",
      });
      const result = await res.json().catch(() => null);
      if (!res.ok || !result?.success) {
        throw new Error(result?.error?.message || "Could not load the report");
      }
      const data: EmployeePerformance[] = result.data?.employees ?? [];
      const statuses: ReportStatusColumn[] = result.data?.statuses ?? [];
      if (data.length === 0) {
        toast.error("No employees match this selection");
        return;
      }

      const rows = buildPerformanceExportRows(
        data,
        statuses,
        (slug) => resolve(slug).actsAs,
      );
      const sheet = XLSX.utils.json_to_sheet(rows);
      sheet["!cols"] = Object.keys(rows[0]).map((key) => ({
        wch: Math.max(10, Math.min(key.length + 2, 28)),
      }));
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, sheet, "Employee Performance");
      XLSX.writeFile(
        workbook,
        `employee-performance_${startDate}_to_${endDate}.xlsx`,
      );

      toast.success(`Downloaded the report for ${data.length} employees`);
      onOpenChange(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Could not download the report",
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Download Employee Performance</DialogTitle>
          <DialogDescription>
            Orders are counted by their order date. Every order status gets its
            own column, with Performance % and Return %.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label>Order date range *</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal"
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange?.from && dateRange.to ? (
                    <>
                      {format(dateRange.from, "LLL dd, y")} -{" "}
                      {format(dateRange.to, "LLL dd, y")}
                    </>
                  ) : (
                    <span>Pick a date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label>Employees</Label>
            <RadioGroup
              value={mode}
              onValueChange={(value) => setMode(value as EmployeeMode)}
              className="gap-2"
            >
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <RadioGroupItem value="all" /> All employees
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <RadioGroupItem value="only" /> Only selected employees
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <RadioGroupItem value="except" /> All except selected employees
              </label>
            </RadioGroup>
          </div>

          {mode !== "all" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>
                  {mode === "only" ? "Include" : "Leave out"} ({selected.size}{" "}
                  selected)
                </Label>
                {selected.size > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 px-2 text-xs"
                    onClick={() => setSelected(new Set())}
                  >
                    Clear
                  </Button>
                )}
              </div>
              <Input
                placeholder="Search employee..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <div className="max-h-56 overflow-y-auto rounded-md border p-2 space-y-1">
                {visibleEmployees.length === 0 ? (
                  <p className="text-sm text-muted-foreground p-2">
                    No employee found.
                  </p>
                ) : (
                  visibleEmployees.map((emp) => (
                    <label
                      key={emp._id}
                      className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-muted cursor-pointer"
                    >
                      <Checkbox
                        checked={selected.has(emp._id)}
                        onCheckedChange={() => toggle(emp._id)}
                      />
                      <span className="truncate">{emp.name || emp.email}</span>
                      {emp.email && emp.name && (
                        <span className="ml-auto truncate text-xs text-muted-foreground">
                          {emp.email}
                        </span>
                      )}
                    </label>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleDownload} disabled={downloading}>
            {downloading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Download Excel
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
