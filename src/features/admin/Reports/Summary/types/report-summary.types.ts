// Report Summary Types
export interface ReportSummaryFilters {
  dateFilter:
    | "today"
    | "yesterday"
    | "last7days"
    | "lastMonth"
    | "thisMonth"
    | "lastYear"
    | "thisYear"
    | "max"
    | "custom";
  customDateRange?: {
    from?: Date;
    to?: Date;
  };
  orderDateFilter: "created" | "steadfast";
  start_date?: string;
  end_date?: string;
}

export interface SalesAmountData {
  totalSalesGrandTotal: string;
  totalSalesOrders: string;
  shippingChargeCollected: string;
  shippingChargeOrders: string;
  orderTotalWithShipping: string;
  orderTotalOrders: string;
  courierChargeFromAPI: string;
  courierAPIOrders: string;
  courierChargeOtherExpense: string;
  returnedPendingCharge: string;
  returnedOrders: string;
  totalCourierCharge: string;
  afterReducingCourierCharge: string;
  purchaseAmountSoldItems: string;
  purchaseUnits: string;
  profitLoss: string;
  profitLossUnits: string;
}

export interface PurchaseSummaryData {
  totalProductPurchased: string;
  totalPayment: string;
  supplierDue: string;
  totalSupplierReturn: string;
  totalOtherCost: string;
}

export interface CourierSummaryData {
  inCourier: string;
  inCourierOrders: string;
  receivableDelivered: string;
  receivableOrders: string;
  pendingReturn: string;
  pendingReturnOrders: string;
  totalOrders: string;
  totalAmount: string;
  purchaseAmountSalesItems: string;
  profitLoss: string;
}

export interface FailedOrderSummaryData {
  totalOrders: string;
  completedDelivered: string;
  canceledReturned: string;
  successRate: string;
}

export interface TotalSummaryData {
  otherExpense: string;
  otherIncome: string;
  salesProfit: string;
  salesProfitUnits: string;
  netIncome: string;
}

export interface ReportSummaryResponse {
  salesAmount: SalesAmountData;
  purchaseSummary: PurchaseSummaryData;
  courierSummary: CourierSummaryData;
  failedOrderSummary: FailedOrderSummaryData;
  totalSummary: TotalSummaryData;
}

// Internal calculation types
export interface SalesCalculationData {
  totalSalesGrandTotal: number;
  totalSalesOrdersCount: number;
  shippingChargeCollected: number;
  shippingChargeOrdersCount: number;
  courierChargeFromAPI: number;
  courierChargeOtherExpense: number;
  returnedPendingCharge: number;
  returnedOrdersCount: number;
  purchaseAmountSoldItems: number;
  purchaseUnits: number;
}

export interface CourierCalculationData {
  inCourierAmount: number;
  inCourierOrdersCount: number;
  receivableDeliveredAmount: number;
  receivableOrdersCount: number;
  pendingReturnAmount: number;
  pendingReturnOrdersCount: number;
  purchaseAmountSalesItems: number;
}

export interface PurchaseCalculationData {
  totalProductPurchased: number;
  totalPayment: number;
  supplierDue: number;
  totalSupplierReturn: number;
  totalOtherCost: number;
}

export interface FailedOrderCalculationData {
  totalOrders: number;
  completedDelivered: number;
  canceledReturned: number;
}

export interface IncomeExpenseCalculationData {
  otherIncome: number;
  otherExpense: number;
}
