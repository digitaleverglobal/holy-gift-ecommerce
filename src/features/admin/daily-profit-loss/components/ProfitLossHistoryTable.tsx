"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StrictUserPermissionsWrapper } from "@/components/UserPermissionsWrapper";
import { PERMISSIONS } from "../../permission/lib/constants";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { DateRange } from "react-day-picker";
import { format } from "date-fns";

interface ProfitLossRecord {
  _id: string;
  date: string;
  totalProducts: number;
  totalRevenue: number;
  adjustedRevenue: number;
  returnAmount: number;
  totalCost: number;
  totalProfit: number;
  profitMargin: number;
  marketingSpends: number;
  otherExpenses: number;
  returnPercentage: number;
  products: Array<{
    _id: string;
    title: string;
    SKU: string;
    special_price: number;
    costPrice: number;
    unitsSold: number;
    totalRevenue: number;
    totalCost: number;
    profit: number;
  }>;
  created_by: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
}

interface ProfitLossHistoryTableProps {
  refreshTrigger?: number;
}

const SKELETON_ROWS = 5;

function TableSkeleton() {
  return (
    <>
      {Array.from({ length: SKELETON_ROWS }).map((_, i) => (
        <TableRow key={i}>
          <TableCell>
            <Skeleton className="h-4 w-24" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-4 w-10" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-4 w-20" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-4 w-20" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-4 w-24" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-5 w-14 rounded-full" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-4 w-20" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-8 w-8 rounded" />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}

export function ProfitLossHistoryTable({
  refreshTrigger,
}: ProfitLossHistoryTableProps) {
  const [records, setRecords] = useState<ProfitLossRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedRecord, setSelectedRecord] = useState<ProfitLossRecord | null>(
    null
  );
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [activeFilter, setActiveFilter] = useState("all");

  const fetchRecords = useCallback(async () => {
    try {
      setIsLoading(true);

      const params = new URLSearchParams({
        page: String(page),
        limit: "10",
      });

      if (dateRange?.from) {
        params.set("startDate", format(dateRange.from, "yyyy-MM-dd"));
      }
      if (dateRange?.to) {
        params.set("endDate", format(dateRange.to, "yyyy-MM-dd"));
      }

      const response = await fetch(
        `/api/admin/daily-profit-loss?${params.toString()}`,
        {
          method: "GET",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
        }
      );

      if (!response.ok) {
        throw new Error("Failed to fetch records");
      }

      const result = await response.json();
      if (result.success) {
        setRecords(result.data.records);
        setTotalPages(result.data.pagination.totalPages);
      } else {
        toast.error(result.error || "Failed to fetch records");
      }
    } catch (error) {
      console.error("Error fetching records:", error);
      toast.error("Failed to fetch profit/loss history");
    } finally {
      setIsLoading(false);
    }
  }, [page, dateRange]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords, refreshTrigger]);

  const handleDateChange = (range: DateRange | undefined) => {
    setDateRange(range);
    setPage(1);
  };

  const handleQuickFilterChange = (
    filterType: string,
    range?: DateRange
  ) => {
    setActiveFilter(filterType);
    setDateRange(range);
    setPage(1);
  };

  const handleViewDetails = (record: ProfitLossRecord) => {
    setSelectedRecord(record);
    setDetailsOpen(true);
  };

  const isInitialLoad = isLoading && records.length === 0 && !dateRange;

  if (isInitialLoad) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">Loading history...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <StrictUserPermissionsWrapper
      permission={PERMISSIONS.DAILY_LOSS_PROFIT.CALCULATED_VALUE}
    >
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Profit/Loss History</CardTitle>
            <DateRangePicker
              onDateChange={handleDateChange}
              onQuickFilterChange={handleQuickFilterChange}
              activeFilter={activeFilter}
              placeholder="Filter by date range"
            />
          </div>
        </CardHeader>
        <CardContent>
          {!isLoading && records.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              {dateRange?.from
                ? "No records found for the selected date range."
                : "No profit/loss records found. Calculate your first report above."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Products</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Cost</TableHead>
                    <TableHead>Profit/Loss</TableHead>
                    <TableHead>Margin</TableHead>
                    <TableHead>Created By</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableSkeleton />
                  ) : (
                    records.map((record) => {
                      const isProfit = record.totalProfit >= 0;
                      return (
                        <TableRow key={record._id}>
                          <TableCell className="font-medium">
                            {new Date(record.date).toLocaleDateString()}
                          </TableCell>
                          <TableCell>{record.totalProducts}</TableCell>
                          <TableCell>
                            ৳{record.adjustedRevenue.toFixed(2)}
                          </TableCell>
                          <TableCell>৳{record.totalCost.toFixed(2)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {isProfit ? (
                                <TrendingUp className="h-4 w-4 text-green-600" />
                              ) : (
                                <TrendingDown className="h-4 w-4 text-red-600" />
                              )}
                              <span
                                className={
                                  isProfit ? "text-green-600" : "text-red-600"
                                }
                              >
                                ৳{Math.abs(record.totalProfit).toFixed(2)}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={isProfit ? "default" : "destructive"}
                              className={
                                isProfit
                                  ? "bg-green-100 text-green-800 hover:bg-green-200"
                                  : ""
                              }
                            >
                              {record.profitMargin.toFixed(2)}%
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">
                            {record.created_by?.name || "Unknown"}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewDetails(record)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {!isLoading && records.length > 0 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
        <DialogContent className="max-w-[95vw] w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Profit/Loss Details -{" "}
              {selectedRecord &&
                new Date(selectedRecord.date).toLocaleDateString()}
            </DialogTitle>
          </DialogHeader>

          {selectedRecord && (
            <div className="space-y-6">
              {/* Summary Cards */}
              <div className="grid grid-cols-4 gap-4">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-blue-600 font-medium">
                    Total Revenue
                  </p>
                  <p className="text-2xl font-bold text-blue-900">
                    ৳{selectedRecord.totalRevenue.toFixed(2)}
                  </p>
                </div>
                <div className="bg-orange-50 p-4 rounded-lg">
                  <p className="text-sm text-orange-600 font-medium">
                    Total Cost
                  </p>
                  <p className="text-2xl font-bold text-orange-900">
                    ৳{selectedRecord.totalCost.toFixed(2)}
                  </p>
                </div>
                <div
                  className={`p-4 rounded-lg ${
                    selectedRecord.totalProfit >= 0
                      ? "bg-green-50"
                      : "bg-red-50"
                  }`}
                >
                  <p
                    className={`text-sm font-medium ${
                      selectedRecord.totalProfit >= 0
                        ? "text-green-600"
                        : "text-red-600"
                    }`}
                  >
                    Net Profit/Loss
                  </p>
                  <p
                    className={`text-2xl font-bold ${
                      selectedRecord.totalProfit >= 0
                        ? "text-green-900"
                        : "text-red-900"
                    }`}
                  >
                    ৳{selectedRecord.totalProfit.toFixed(2)}
                  </p>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <p className="text-sm text-purple-600 font-medium">
                    Profit Margin
                  </p>
                  <p className="text-2xl font-bold text-purple-900">
                    {selectedRecord.profitMargin.toFixed(2)}%
                  </p>
                </div>
              </div>

              {/* Expenses */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">Marketing Spends</p>
                  <p className="text-lg font-semibold">
                    ৳{selectedRecord.marketingSpends.toFixed(2)}
                  </p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">Other Expenses</p>
                  <p className="text-lg font-semibold">
                    ৳{selectedRecord.otherExpenses.toFixed(2)}
                  </p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm text-gray-600">Return %</p>
                  <p className="text-lg font-semibold">
                    {selectedRecord.returnPercentage.toFixed(2)}%
                  </p>
                </div>
              </div>

              {/* Products Table */}
              <div>
                <h3 className="text-lg font-semibold mb-3">
                  Product Breakdown
                </h3>
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Units Sold</TableHead>
                        <TableHead>Revenue</TableHead>
                        <TableHead>Cost</TableHead>
                        <TableHead>Profit</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedRecord.products.map((product) => (
                        <TableRow key={product._id}>
                          <TableCell className="font-medium">
                            {product.title}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {product.SKU}
                          </TableCell>
                          <TableCell>{product.unitsSold}</TableCell>
                          <TableCell>
                            ৳{product.totalRevenue.toFixed(2)}
                          </TableCell>
                          <TableCell>৳{product.totalCost.toFixed(2)}</TableCell>
                          <TableCell>
                            <span
                              className={
                                product.profit >= 0
                                  ? "text-green-600"
                                  : "text-red-600"
                              }
                            >
                              ৳{product.profit.toFixed(2)}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Metadata */}
              <div className="text-sm text-muted-foreground border-t pt-4">
                <p>
                  Created by: {selectedRecord.created_by?.name} (
                  {selectedRecord.created_by?.email})
                </p>
                <p>
                  Created at:{" "}
                  {new Date(selectedRecord.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </StrictUserPermissionsWrapper>
  );
}
