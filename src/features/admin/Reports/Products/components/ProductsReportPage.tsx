"use client";

import { ProductReportResponse } from "../types/products-report.types";
import { ProductsReportFilters } from "./ProductsReportFilters";
import { ProductsReportTable } from "./ProductsReportTable";

interface ProductsReportPageProps {
  reportData: ProductReportResponse["data"];
}

export function ProductsReportPage({ reportData }: ProductsReportPageProps) {
  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Products Report
        </h1>
      </div>
      {/* Filters */}
      <ProductsReportFilters />

      {/* Report Table */}
      <ProductsReportTable
        products={reportData.products}
        pagination={reportData.pagination}
        summary={reportData.summary}
      />
    </div>
  );
}
