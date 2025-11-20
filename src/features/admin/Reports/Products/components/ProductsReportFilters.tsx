"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, X } from "lucide-react";

export function ProductsReportFilters() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [stockStatus, setStockStatus] = useState(
    searchParams.get("stock_status") || "all"
  );

  const handleSearch = () => {
    const params = new URLSearchParams(searchParams.toString());

    if (search) {
      params.set("search", search);
    } else {
      params.delete("search");
    }

    params.delete("page"); // Reset to page 1
    router.push(`/admin/reports/products?${params.toString()}`, {
      scroll: false,
    });
  };

  const handleStockStatusChange = (value: string) => {
    setStockStatus(value);
    const params = new URLSearchParams(searchParams.toString());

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

  const handleClearFilters = () => {
    setSearch("");
    setStockStatus("all");
    router.push("/admin/reports/products", { scroll: false });
  };

  const hasActiveFilters = search || stockStatus !== "all";

  return (
    <Card className="gap-0">
      <CardHeader>
        <CardTitle>Filters</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Search */}
          <div className="md:col-span-2">
            <div className="flex gap-2">
              <Input
                placeholder="Search by product name or SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleSearch();
                  }
                }}
              />
              <Button onClick={handleSearch} size="icon">
                <Search className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Stock Status */}
          <div>
            <Select value={stockStatus} onValueChange={handleStockStatusChange}>
              <SelectTrigger>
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
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <div>
              <Button
                variant="outline"
                onClick={handleClearFilters}
                className="w-full"
              >
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
