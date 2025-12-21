"use client";
import React, { useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RefreshCw, Package } from "lucide-react";
import { format } from "date-fns";
import Image from "next/image";
import { DateRange } from "react-day-picker";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import {
  useTopProductsStats,
  TopProduct,
} from "@/features/admin/dashboard/hooks/useTrendStats";
import { formatCurrency } from "@/utils/formatCurrency";
import { getFullUrl } from "@/lib/uploadToCloud";

export const TopProductsCard: React.FC = () => {
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [activeFilter, setActiveFilter] = useState<string>("all");

  const {
    stats: productsStats,
    isLoading: productsLoading,
    error: productsError,
    refetch: refetchProducts,
  } = useTopProductsStats();

  const handleDateRangeChange = useCallback(
    (range: DateRange | undefined) => {
      setDateRange(range);
      setActiveFilter("custom");
      if ((range?.from && range?.to) || (!range?.from && !range?.to)) {
        refetchProducts(range?.from, range?.to);
      }
    },
    [refetchProducts]
  );

  const handleRefresh = () => {
    refetchProducts(dateRange?.from, dateRange?.to);
  };

  if (productsError) {
    return (
      <Card className="h-full">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="text-base font-medium flex items-center gap-2">
            <Package className="h-4 w-4" />
            Top 7 Products
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={productsLoading}
          >
            <RefreshCw
              className={`h-4 w-4 ${productsLoading ? "animate-spin" : ""}`}
            />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="text-center text-red-500 p-4">
            Error: {productsError}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base font-medium flex items-center gap-2">
          <Package className="h-4 w-4" />
          Top 7 Products
        </CardTitle>
        <div className="flex items-center gap-2">
          <DateRangePicker
            defaultValue={dateRange}
            onDateChange={handleDateRangeChange}
            onQuickFilterChange={(filterType, range) => {
              setActiveFilter(filterType);
              if (filterType === "all") {
                setDateRange(undefined);
                refetchProducts();
              } else if (range) {
                setDateRange(range);
                refetchProducts(range.from, range.to);
              }
            }}
            activeFilter={activeFilter}
            className="w-auto"
            placeholder="Filter by date"
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={productsLoading}
          >
            <RefreshCw
              className={`h-4 w-4 ${productsLoading ? "animate-spin" : ""}`}
            />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-xs text-muted-foreground mb-4">
          Top selling products by revenue
          {productsStats?.period && (
            <div className="mt-1">
              Period:{" "}
              {format(new Date(productsStats.period.start), "MMM dd, yyyy")} -{" "}
              {format(new Date(productsStats.period.end), "MMM dd, yyyy")}
            </div>
          )}
        </div>

        {productsLoading ? (
          <div className="space-y-4">
            {[...Array(7)].map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg border">
                  <div className="flex-shrink-0 w-6 h-6 bg-gray-200 rounded-full"></div>
                  <div className="flex-shrink-0 w-12 h-12 bg-gray-200 rounded-md"></div>
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                  <div className="text-right space-y-2">
                    <div className="h-4 bg-gray-200 rounded w-16"></div>
                    <div className="h-3 bg-gray-200 rounded w-12"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : productsStats?.products && productsStats.products.length > 0 ? (
          <div className="space-y-3">
            {productsStats.products.map(
              (product: TopProduct, index: number) => (
                <div
                  key={product.id}
                  className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg border hover:border-gray-300 transition-colors"
                >
                  <div className="flex-shrink-0">
                    <div className="w-6 h-6 bg-primary text-primary-foreground rounded-full flex items-center justify-center text-xs font-medium">
                      {index + 1}
                    </div>
                  </div>
                  <div className="flex-shrink-0">
                    <Image
                      src={getFullUrl(product.image)}
                      alt={product.name}
                      width={48}
                      height={48}
                      className="rounded-md object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          "/placeholder-image.png";
                      }}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-sm text-gray-900 truncate">
                      {product.name}
                    </h4>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>Units: {product.totalUnits}</span>
                      <span>Orders: {product.orderCount}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm text-gray-900">
                      {formatCurrency(product.totalAmount)}
                    </p>
                    <p className="text-xs text-muted-foreground">Revenue</p>
                  </div>
                </div>
              )
            )}
          </div>
        ) : (
          <div className="text-center text-muted-foreground py-8">
            <Package className="h-8 w-8 mx-auto mb-2 text-gray-400" />
            <p>No products data available for the selected period</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
