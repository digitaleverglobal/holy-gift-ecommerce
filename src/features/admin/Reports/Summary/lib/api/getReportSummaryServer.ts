import { cookies } from "next/headers";
import { connectToDatabase } from "@/database/db";
import { ReportSummaryFiltersType } from "../../validation/report-summary.validation";
import {
  ReportSummaryResponse,
  SalesAmountData,
  PurchaseSummaryData,
  CourierSummaryData,
  FailedOrderSummaryData,
  TotalSummaryData,
} from "../../types/report-summary.types";
import {
  calculateSalesAmount,
  calculateCourierSummary,
  calculatePurchaseSummary,
  calculateFailedOrderSummary,
  calculateIncomeExpense,
} from "../services/report-calculations";
import {
  formatCurrency,
  formatOrderCount,
  formatUnitCount,
  formatPercentage,
  calculateSuccessRate,
} from "../services/formatting-utils";

// Server-side function for API route usage
export async function getReportSummary(
  filters: ReportSummaryFiltersType
): Promise<ReportSummaryResponse> {
  await connectToDatabase();

  // Calculate all the required data in parallel
  const [
    salesData,
    courierData,
    purchaseData,
    failedOrderData,
    incomeExpenseData,
  ] = await Promise.all([
    calculateSalesAmount(filters),
    calculateCourierSummary(filters),
    calculatePurchaseSummary(filters),
    calculateFailedOrderSummary(filters),
    calculateIncomeExpense(filters),
  ]);

  // Calculate derived values
  const orderTotalWithShipping =
    salesData.totalSalesGrandTotal + salesData.shippingChargeCollected;
  const totalCourierCharge =
    salesData.courierChargeFromAPI +
    salesData.courierChargeOtherExpense +
    salesData.returnedPendingCharge;
  const afterReducingCourierCharge =
    orderTotalWithShipping - totalCourierCharge;
  const salesProfit =
    afterReducingCourierCharge - salesData.purchaseAmountSoldItems;

  // Courier summary calculations
  const courierTotalOrders =
    courierData.inCourierOrdersCount + courierData.receivableOrdersCount;
  const courierTotalAmount =
    courierData.inCourierAmount + courierData.receivableDeliveredAmount;
  const courierProfit =
    courierTotalAmount - courierData.purchaseAmountSalesItems;

  // Total summary calculations
  const netIncome =
    salesProfit +
    incomeExpenseData.otherIncome -
    incomeExpenseData.otherExpense;

  // Failed order success rate
  const successRate = calculateSuccessRate(
    failedOrderData.completedDelivered,
    failedOrderData.totalOrders
  );

  // Format the response data
  const salesAmount: SalesAmountData = {
    totalSalesGrandTotal: formatCurrency(salesData.totalSalesGrandTotal),
    totalSalesOrders: formatOrderCount(salesData.totalSalesOrdersCount),
    shippingChargeCollected: formatCurrency(salesData.shippingChargeCollected),
    shippingChargeOrders: formatOrderCount(salesData.shippingChargeOrdersCount),
    orderTotalWithShipping: formatCurrency(orderTotalWithShipping),
    orderTotalOrders: formatOrderCount(salesData.totalSalesOrdersCount),
    courierChargeFromAPI: formatCurrency(salesData.courierChargeFromAPI),
    courierAPIOrders: formatOrderCount(salesData.totalSalesOrdersCount),
    courierChargeOtherExpense: formatCurrency(
      salesData.courierChargeOtherExpense
    ),
    returnedPendingCharge: formatCurrency(salesData.returnedPendingCharge),
    returnedOrders: formatOrderCount(salesData.returnedOrdersCount),
    totalCourierCharge: formatCurrency(totalCourierCharge),
    afterReducingCourierCharge: formatCurrency(afterReducingCourierCharge),
    purchaseAmountSoldItems: formatCurrency(salesData.purchaseAmountSoldItems),
    purchaseUnits: formatUnitCount(salesData.purchaseUnits),
    profitLoss: formatCurrency(salesProfit),
    profitLossUnits: formatUnitCount(salesData.purchaseUnits),
  };

  const purchaseSummary: PurchaseSummaryData = {
    totalProductPurchased: formatCurrency(purchaseData.totalProductPurchased),
    totalPayment: formatCurrency(purchaseData.totalPayment),
    supplierDue: formatCurrency(purchaseData.supplierDue),
    totalSupplierReturn: formatCurrency(purchaseData.totalSupplierReturn),
    totalOtherCost: formatCurrency(purchaseData.totalOtherCost),
  };

  const courierSummary: CourierSummaryData = {
    inCourier: formatCurrency(courierData.inCourierAmount),
    inCourierOrders: formatOrderCount(courierData.inCourierOrdersCount),
    receivableDelivered: formatCurrency(courierData.receivableDeliveredAmount),
    receivableOrders: formatOrderCount(courierData.receivableOrdersCount),
    pendingReturn: formatCurrency(courierData.pendingReturnAmount),
    pendingReturnOrders: formatOrderCount(courierData.pendingReturnOrdersCount),
    totalOrders: courierTotalOrders.toString(),
    totalAmount: formatCurrency(courierTotalAmount),
    purchaseAmountSalesItems: formatCurrency(
      courierData.purchaseAmountSalesItems
    ),
    profitLoss: formatCurrency(courierProfit),
  };

  const failedOrderSummary: FailedOrderSummaryData = {
    totalOrders: failedOrderData.totalOrders.toString(),
    completedDelivered: failedOrderData.completedDelivered.toString(),
    canceledReturned: failedOrderData.canceledReturned.toString(),
    successRate: formatPercentage(successRate),
  };

  const totalSummary: TotalSummaryData = {
    otherExpense: formatCurrency(incomeExpenseData.otherExpense),
    otherIncome: formatCurrency(incomeExpenseData.otherIncome),
    salesProfit: formatCurrency(salesProfit),
    salesProfitUnits: formatUnitCount(salesData.purchaseUnits),
    netIncome: formatCurrency(netIncome),
  };

  return {
    salesAmount,
    purchaseSummary,
    courierSummary,
    failedOrderSummary,
    totalSummary,
  };
}

// Client-side fetch function for server components (similar to incomes pattern)
export interface ReportSummaryParams {
  orderDateFilter?: string;
  start_date?: string;
  end_date?: string;
}

export const fetchReportSummaryServer = async (
  params?: ReportSummaryParams
): Promise<ReportSummaryResponse> => {
  const queryString = params
    ? "?" +
      Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
    : "";

  const cookieStore = await cookies();
  const cookieHeader = cookieStore.toString();

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/admin/reports/summary${queryString}`,
    {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      cache: "no-store", // Ensure fresh data for reports
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch report summary data");
  }

  return response.json();
};
