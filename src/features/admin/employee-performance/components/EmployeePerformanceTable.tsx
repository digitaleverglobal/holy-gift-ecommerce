"use client";

import { useRouter, useSearchParams } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Eye, ChevronLeft, ChevronRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmployeePerformance } from "../types/employee-performance.types";

interface EmployeePerformanceTableProps {
  employees: EmployeePerformance[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export function EmployeePerformanceTable({
  employees,
  pagination,
}: EmployeePerformanceTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Handle page changes
  const handlePageChange = (page: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", page.toString());
    router.push(`/admin/reports/employee-performance?${params.toString()}`, {
      scroll: false,
    });
  };

  // Handle limit changes
  const handleLimitChange = (limit: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("limit", limit);
    params.delete("page"); // Reset to page 1
    router.push(`/admin/reports/employee-performance?${params.toString()}`, {
      scroll: false,
    });
  };

  // Handle view employee detail
  const handleViewEmployee = (employeeId: string) => {
    const params = new URLSearchParams(searchParams.toString());
    const queryString = params.toString();
    const url = queryString
      ? `/admin/reports/employee-performance/${employeeId}?${queryString}`
      : `/admin/reports/employee-performance/${employeeId}`;
    router.push(url);
  };

  // Get performance color
  const getPerformanceColor = (percentage: number) => {
    if (isNaN(percentage) || percentage === 0) return "text-gray-500";
    if (percentage >= 80) return "text-orange-200";
    if (percentage >= 60) return "text-blue-600";
    if (percentage >= 40) return "text-yellow-600";
    return "text-white";
  };

  // Get performance badge variant
  const getPerformanceBadgeVariant = (
    percentage: number,
  ): "default" | "secondary" | "destructive" | "outline" => {
    if (isNaN(percentage) || percentage === 0) return "outline";
    if (percentage >= 80) return "default";
    if (percentage >= 40) return "secondary";
    return "destructive";
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat().format(num);
  };

  if (employees.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-gray-500">
            <p className="text-lg font-medium">No employees found</p>
            <p className="text-sm">
              Try adjusting your filters to see more results.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-gradient-to-br from-white/50 via-white/30 to-white/10 backdrop-blur-sm">
      <CardHeader>
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold">
              Employee Performance Report
            </h3>
            <p className="text-sm text-gray-600">
              Showing {employees.length} of {pagination.total} employees
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Rows per page:</span>
            <Select
              value={pagination.limit.toString()}
              onValueChange={handleLimitChange}
            >
              <SelectTrigger className="w-20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="25">25</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[200px]">Employee</TableHead>
                <TableHead className="text-center">Total Assigned</TableHead>
                <TableHead className="text-center">Completed</TableHead>
                <TableHead className="text-center">Delivered</TableHead>
                <TableHead className="text-center">Cancelled</TableHead>
                <TableHead className="text-center">Pending</TableHead>
                <TableHead className="text-center">Total Amount</TableHead>
                <TableHead className="text-center">
                  Total Success (Completed+Delivered)
                </TableHead>
                <TableHead className="text-center">Performance</TableHead>
                <TableHead className="text-center">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {employees.map((employee) => (
                <TableRow key={employee._id} className="hover:bg-gray-50">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage
                          src={employee.employee.image}
                          alt={employee.employee.name}
                        />
                        <AvatarFallback>
                          {employee.employee.name
                            ?.split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">
                          {employee.employee.name || "N/A"}
                        </div>
                        <div className="text-sm text-gray-500">
                          {employee.employee.email}
                        </div>
                        {employee.employee.phone && (
                          <div className="text-sm text-gray-400">
                            {employee.employee.phone}
                          </div>
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="space-y-1">
                      <Badge variant="outline" className="font-mono">
                        {formatNumber(employee.totalAssigned)}
                      </Badge>
                      <div className="text-xs text-gray-600">
                        ৳{formatNumber(employee.totalAssignedAmount || 0)}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="space-y-1">
                      <Badge
                        variant="default"
                        className="bg-green-100 text-green-800 font-mono"
                      >
                        {formatNumber(employee.completedOrders)}
                      </Badge>
                      <div className="text-xs text-green-700">
                        ৳{formatNumber(employee.completedAmount || 0)}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="space-y-1">
                      <Badge
                        variant="default"
                        className="bg-blue-100 text-blue-800 font-mono"
                      >
                        {formatNumber(employee.deliveredOrders)}
                      </Badge>
                      <div className="text-xs text-blue-700">
                        ৳{formatNumber(employee.deliveredAmount || 0)}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="space-y-1">
                      <Badge
                        variant="default"
                        className="bg-red-100 text-red-800 font-mono"
                      >
                        {formatNumber(employee.cancelledOrders)}
                      </Badge>
                      <div className="text-xs text-red-700">
                        ৳{formatNumber(employee.cancelledAmount || 0)}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="space-y-1">
                      <Badge
                        variant="default"
                        className="bg-yellow-100 text-yellow-800 font-mono"
                      >
                        {formatNumber(employee.pendingOrders)}
                      </Badge>
                      <div className="text-xs text-yellow-700">
                        ৳{formatNumber(employee.pendingAmount || 0)}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="space-y-1">
                      <div className="font-semibold text-lg text-blue-600">
                        ৳{formatNumber(employee.totalOrderAmount || 0)}
                      </div>
                      <div className="text-xs text-gray-500">Total Amount</div>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="space-y-1">
                      <Badge
                        variant="default"
                        className="bg-green-100 text-green-800 font-mono"
                      >
                        {formatNumber(
                          employee.completedOrders + employee.deliveredOrders,
                        )}
                      </Badge>
                      <div className="text-xs text-green-700">
                        ৳
                        {formatNumber(
                          employee.completedAmount + employee.deliveredAmount ||
                            0,
                        )}
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress
                        value={
                          isNaN(employee.performancePercentage)
                            ? 0
                            : employee.performancePercentage
                        }
                        className={`flex-1 h-2 ${
                          isNaN(employee.performancePercentage) ||
                          employee.performancePercentage === 0
                            ? "opacity-30"
                            : ""
                        }`}
                      />
                      <Badge
                        variant={getPerformanceBadgeVariant(
                          employee.performancePercentage,
                        )}
                        className={`min-w-[60px] font-mono ${getPerformanceColor(
                          employee.performancePercentage,
                        )}`}
                      >
                        {isNaN(employee.performancePercentage) ||
                        (employee.totalAssigned === 0 &&
                          employee.completedOrders === 0)
                          ? "0.0%"
                          : `${employee.performancePercentage.toFixed(1)}%`}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewEmployee(employee.employee._id)}
                      className="h-8 w-8 p-0"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <div className="text-sm text-gray-600">
              Page {pagination.page} of {pagination.totalPages} (
              {pagination.total} total employees)
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={!pagination.hasPrev}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={!pagination.hasNext}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
