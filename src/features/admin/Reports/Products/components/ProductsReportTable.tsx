"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Pagination from "@/components/Shared/Pagination";
import { ProductReportItem } from "../types/products-report.types";
import { createColumns } from "./columns";

interface ProductsReportTableProps {
  products: ProductReportItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  summary: {
    total_products: number;
    total_stock_value: number;
    total_stock_sale_value: number;
    total_purchased_amount: number;
    total_sold_amount: number;
  };
}

export function ProductsReportTable({
  products,
  pagination,
  summary,
}: ProductsReportTableProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentPage = Number(searchParams?.get("page") || 1);

  const updateQuery = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams?.toString());
    params.set(key, value);
    router.push(`/admin/reports/products?${params.toString()}`, {
      scroll: false,
    });
  };

  const handleViewDetails = (variantId: string) => {
    const params = new URLSearchParams(searchParams?.toString());
    const queryString = params.toString();
    const url = queryString
      ? `/admin/reports/products/${variantId}?${queryString}`
      : `/admin/reports/products/${variantId}`;
    router.push(url);
  };

  const handleStockStatusChange = (value: string) => {
    const params = new URLSearchParams(searchParams?.toString());

    if (value !== "all") {
      params.set("stock_status", value);
    } else {
      params.delete("stock_status");
    }

    params.delete("page");
    router.push(`/admin/reports/products?${params.toString()}`, {
      scroll: false,
    });
  };

  const formatCurrency = (amount: number) => {
    return `৳${amount.toLocaleString("en-BD", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const columns = createColumns(handleViewDetails);

  const stockStatusFilter = (
    <Select
      value={searchParams?.get("stock_status") || "all"}
      onValueChange={handleStockStatusChange}
    >
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Stock Status" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All Stock</SelectItem>
        <SelectItem value="in_stock">In Stock (&gt;10)</SelectItem>
        <SelectItem value="low_stock">Low Stock (1-10)</SelectItem>
        <SelectItem value="out_of_stock">Out of Stock (0)</SelectItem>
        <SelectItem value="negative">Negative Stock</SelectItem>
      </SelectContent>
    </Select>
  );

  if (products.length === 0) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-gray-500">
            <p className="text-lg font-medium">No products found</p>
            <p className="text-sm">
              Try adjusting your filters to see more results.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-gray-600">Total Products</div>
            <div className="text-2xl font-bold">{summary.total_products}</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-gray-600">Stock Value (Purchase)</div>
            <div className="text-2xl font-bold text-blue-600">
              {formatCurrency(summary.total_stock_value)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-gray-600">Stock Value (Sale)</div>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(summary.total_stock_sale_value)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-gray-600">Total Purchased</div>
            <div className="text-2xl font-bold text-orange-600">
              {formatCurrency(summary.total_purchased_amount)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-sm text-gray-600">Total Sold Amount</div>
            <div className="text-2xl font-bold text-purple-600">
              {formatCurrency(summary.total_sold_amount)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Products DataTable */}
      <Card>
        <CardContent className="p-6">
          <DataTable
            columns={columns}
            data={products}
            searchKey="product_info"
            searchPlaceholder="Search by product name, SKU, or unit..."
            customFilter={stockStatusFilter}
          />
          {/* Pagination */}
          <Pagination
            pagination={pagination}
            currentPage={currentPage}
            updateQuery={updateQuery}
          />
        </CardContent>
      </Card>
    </div>
  );
}
