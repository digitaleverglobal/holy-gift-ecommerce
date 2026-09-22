"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Users } from "lucide-react";
import api from "@/lib/api";

interface EmployeeCount {
  id: string;
  name: string;
  email: string;
  count: number;
}

interface SummaryResponse {
  unassigned: number;
  employees: EmployeeCount[];
  total: number;
}

// Shows how many Incomplete Orders are unassigned and how many each
// employee currently has, scoped to whatever date range / status the page
// is currently filtered to (so the numbers here match the page).
const EmployeeAssignmentSummaryDialog = () => {
  const searchParams = useSearchParams();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<SummaryResponse | null>(null);

  const fetchSummary = async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      const from = searchParams.get("from");
      const to = searchParams.get("to");
      const status = searchParams.get("status");
      if (from) params.from = from;
      if (to) params.to = to;
      if (status) params.status = status;

      const response = await api.get(
        "/order-management/incomplete-order/employee-summary",
        { params },
      );
      setSummary(response.data?.data ?? null);
    } catch (err: any) {
      setError(
        err.response?.data?.error?.message ||
          "Failed to load employee assignment summary",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) fetchSummary();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 mt-4">
          <Users className="h-4 w-4" />
          Employee Overview
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto md:max-w-lg">
        <DialogHeader>
          <DialogTitle>Incomplete Orders by Employee</DialogTitle>
        </DialogHeader>

        {loading ? (
          <div className="py-8 text-center text-sm text-gray-500">
            Loading...
          </div>
        ) : error ? (
          <div className="py-8 text-center text-sm text-red-500">{error}</div>
        ) : summary ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border bg-amber-50 border-amber-200 px-4 py-3">
              <span className="text-sm font-medium text-gray-700">
                Unassigned
              </span>
              <Badge variant="secondary" className="text-base font-semibold">
                {summary.unassigned}
              </Badge>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Employee</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.employees.length ? (
                  summary.employees.map((emp) => (
                    <TableRow key={emp.id}>
                      <TableCell>
                        <div className="font-medium">{emp.name}</div>
                        {emp.email && (
                          <div className="text-xs text-gray-500">
                            {emp.email}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        {emp.count}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={2}
                      className="text-center text-sm text-gray-500"
                    >
                      No orders currently assigned to any employee.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>

            <div className="flex items-center justify-between border-t pt-3 text-sm">
              <span className="text-gray-600">Total (matching filters)</span>
              <span className="font-semibold">{summary.total}</span>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};

export default EmployeeAssignmentSummaryDialog;
