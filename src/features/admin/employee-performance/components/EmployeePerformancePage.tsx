"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  EmployeePerformance,
  ReportStatusColumn,
} from "../types/employee-performance.types";
import { EmployeePerformanceFilters } from "./EmployeePerformanceFilters";
import { EmployeePerformanceTable } from "./EmployeePerformanceTable";
import { EmployeePerformanceExportDialog } from "./EmployeePerformanceExportDialog";

interface EmployeePerformancePageProps {
  performanceData: {
    employees: EmployeePerformance[];
    statuses?: ReportStatusColumn[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
  employeesData?: Array<{ _id: string; name: string; email: string }>;
}

export function EmployeePerformancePage({
  performanceData,
  employeesData = [],
}: EmployeePerformancePageProps) {
  const [exportOpen, setExportOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <EmployeePerformanceFilters employees={employeesData} />

      <div className="flex justify-end">
        <Button onClick={() => setExportOpen(true)} className="gap-2">
          <Download className="h-4 w-4" />
          Download Report
        </Button>
      </div>

      {/* Performance Table */}
      <EmployeePerformanceTable
        employees={performanceData.employees}
        statuses={performanceData.statuses ?? []}
        pagination={performanceData.pagination}
      />

      <EmployeePerformanceExportDialog
        open={exportOpen}
        onOpenChange={setExportOpen}
      />
    </div>
  );
}
