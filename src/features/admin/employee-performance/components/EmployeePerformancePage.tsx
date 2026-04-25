"use client";

import { EmployeePerformance } from "../types/employee-performance.types";
import { EmployeePerformanceFilters } from "./EmployeePerformanceFilters";
import { EmployeePerformanceTable } from "./EmployeePerformanceTable";

interface EmployeePerformancePageProps {
  performanceData: {
    employees: EmployeePerformance[];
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
  console.log("employeesData", employeesData);
  return (
    <div className="space-y-6">
      {/* Filters */}
      <EmployeePerformanceFilters employees={employeesData} />

      {/* Performance Table */}
      <EmployeePerformanceTable
        employees={performanceData.employees}
        pagination={performanceData.pagination}
      />
    </div>
  );
}
