"use client";

import { useState } from "react";
import { FilterSection, FilterState } from "./FilterSection";
import { SalesAmountSection } from "./SalesAmountSection";
import { PurchaseSummarySection } from "./PurchaseSummarySection";
import { CourierSummarySection } from "./CourierSummarySection";
import { FailedOrderSummarySection } from "./FailedOrderSummarySection";
import { TotalSummarySection } from "./TotalSummarySection";

// Mock data - replace with actual API calls
const mockData = {
  salesAmount: {
    totalSalesGrandTotal: "3,639,179.00 Tk",
    totalSalesOrders: "5232 Orders",
    shippingChargeCollected: "470,730.00 Tk",
    shippingChargeOrders: "5232 Orders",
    orderTotalWithShipping: "4,109,909.00 Tk",
    orderTotalOrders: "5232 Orders",
    courierChargeFromAPI: "0.00 Tk",
    courierAPIOrders: "5232 Orders",
    courierChargeOtherExpense: "0.00 Tk",
    returnedPendingCharge: "-130.00 Tk",
    returnedOrders: "335 Order",
    totalCourierCharge: "-130.00 Tk",
    afterReducingCourierCharge: "4,110,039.00 Tk",
    purchaseAmountSoldItems: "63,345.00 Tk",
    purchaseUnits: "5327 Unit",
    profitLoss: "4,046,694.00 Tk",
    profitLossUnits: "5327 Unit",
  },
  purchaseSummary: {
    totalProductPurchased: "0.00 Tk",
    totalPayment: "0.00 Tk",
    supplierDue: "0.00 Tk",
    totalSupplierReturn: "0.00 Tk",
    totalOtherCost: "0.00 Tk",
  },
  courierSummary: {
    inCourier: "2,018,900.00 Tk",
    inCourierOrders: "2880 Orders",
    receivableDelivered: "9,958.00 Tk",
    receivableOrders: "13 Orders",
    pendingReturn: "226,377.00 Tk",
    pendingReturnOrders: "331 Orders",
    totalOrders: "2893",
    totalAmount: "2,028,858.00 Tk",
    purchaseAmountSalesItems: "18,025.00 Tk",
    profitLoss: "2,010,833.00 Tk",
  },
  failedOrderSummary: {
    totalOrders: "524",
    completedDelivered: "202",
    canceledReturned: "15",
    successRate: "38.55",
  },
  totalSummary: {
    otherExpense: "0.00 Tk",
    otherIncome: "0.00 Tk",
    salesProfit: "4,046,694.00 Tk",
    salesProfitUnits: "5327 Unit",
    netIncome: "4,046,694.00 Tk",
  },
};

export default function ReportsSummaryPage() {
  const [filters, setFilters] = useState<FilterState>({
    dateFilter: "today",
    orderDateFilter: "created",
  });

  const handleFiltersChange = (newFilters: FilterState) => {
    setFilters(newFilters);
    // Here you would typically make API calls to fetch new data based on filters
    console.log("Filters changed:", newFilters);
  };

  return (
    <div className="container mx-auto w-full">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Report Summary</h1>
        <p className="text-gray-600 mt-2">
          Comprehensive overview of your e-commerce performance
        </p>
      </div>

      <FilterSection onFiltersChange={handleFiltersChange} />

      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SalesAmountSection data={mockData.salesAmount} />
          <PurchaseSummarySection data={mockData.purchaseSummary} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CourierSummarySection data={mockData.courierSummary} />
          <FailedOrderSummarySection data={mockData.failedOrderSummary} />
        </div>

        <TotalSummarySection data={mockData.totalSummary} />
      </div>
    </div>
  );
}
