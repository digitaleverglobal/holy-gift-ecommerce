import { OrderModel, OrderItemModel } from "@/database/models";
import { PurchaseModel } from "@/features/admin/purchase/schema/purchaseSchema";
import { PurchaseItemModel } from "@/features/admin/purchase/schema/purchaseItemSchema";
import { IncomeModel } from "@/features/admin/incomes/income/schema/income.schema";
import { ExpenseModel } from "@/features/admin/expenses/expense/schema/expense.schema";
import {
  SalesCalculationData,
  CourierCalculationData,
  PurchaseCalculationData,
  FailedOrderCalculationData,
  IncomeExpenseCalculationData,
} from "../../types/report-summary.types";
import { getDateRange, getOrderDateFilter } from "./date-utils";
import { ReportSummaryFiltersType } from "../../validation/report-summary.validation";

export async function calculateSalesAmount(
  filters: ReportSummaryFiltersType
): Promise<SalesCalculationData> {
  const { startDate, endDate } = getDateRange(filters);
  const dateField = getOrderDateFilter(filters.orderDateFilter);

  // Create date filter based on the selected order date filter
  const dateFilter: any = {};
  if (dateField === "steadfast_sent_at") {
    dateFilter.steadfast_sent_at = {
      $gte: startDate,
      $lte: endDate,
      $ne: null, // Only include orders that have steadfast_sent_at set
    };
  } else {
    dateFilter.createdAt = {
      $gte: startDate,
      $lte: endDate,
    };
  }

  // Get orders with status: in_courier, delivered, completed
  const salesStatusFilter = {
    ...dateFilter,
    order_status: {
      $in: ["in_courier", "delivered", "completed"],
    },
  };

  // Calculate sales amount data
  const [
    salesTotalResult,
    salesOrdersCount,
    shippingChargeResult,
    shippingOrdersCount,
    courierChargeResult,
    returnedOrdersResult,
    returnedOrdersCount,
  ] = await Promise.all([
    // Total sales grand total
    OrderModel.aggregate([
      { $match: salesStatusFilter },
      { $group: { _id: null, total: { $sum: "$grand_total" } } },
    ]),

    // Total sales orders count
    OrderModel.countDocuments(salesStatusFilter),

    // Shipping charge collected
    OrderModel.aggregate([
      { $match: salesStatusFilter },
      { $group: { _id: null, total: { $sum: "$shipping_charge" } } },
    ]),

    // Shipping charge orders count (same as sales orders)
    OrderModel.countDocuments(salesStatusFilter),

    // Courier charge from API (assuming it's stored in courier_charge_to_me)
    OrderModel.aggregate([
      { $match: salesStatusFilter },
      { $group: { _id: null, total: { $sum: "$courier_charge_to_me" } } },
    ]),

    // Returned/pending return orders courier charge
    OrderModel.aggregate([
      {
        $match: {
          ...dateFilter,
          order_status: {
            $in: ["returned", "pending_return", "demaged"],
          },
        },
      },
      { $group: { _id: null, total: { $sum: "$courier_charge_to_me" } } },
    ]),

    // Count of returned orders
    OrderModel.countDocuments({
      ...dateFilter,
      order_status: {
        $in: ["returned", "pending_return", "demaged"],
      },
    }),
  ]);

  // Get purchase amount of sold items
  const soldItemsResult = await OrderItemModel.aggregate([
    {
      $lookup: {
        from: "orders",
        localField: "order_id",
        foreignField: "_id",
        as: "order",
      },
    },
    {
      $unwind: "$order",
    },
    {
      $match: {
        [`order.${dateField}`]:
          dateField === "steadfast_sent_at"
            ? {
                $gte: startDate,
                $lte: endDate,
                $ne: null,
              }
            : {
                $gte: startDate,
                $lte: endDate,
              },
        "order.order_status": {
          $in: ["in_courier", "delivered", "completed"],
        },
      },
    },
    {
      $lookup: {
        from: "purchaseitems",
        let: { variantId: "$product_variant_id" },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ["$product_variant_id", "$$variantId"] },
            },
          },
          {
            $sort: { created_at: -1 },
          },
          {
            $limit: 1,
          },
        ],
        as: "latestPurchase",
      },
    },
    {
      $addFields: {
        purchasePrice: {
          $ifNull: [{ $arrayElemAt: ["$latestPurchase.unit_cost", 0] }, 0],
        },
      },
    },
    {
      $group: {
        _id: null,
        totalPurchaseAmount: {
          $sum: {
            $multiply: ["$quantity", "$purchasePrice"],
          },
        },
        totalUnits: {
          $sum: "$quantity",
        },
      },
    },
  ]);

  const totalSalesGrandTotal = salesTotalResult[0]?.total || 0;
  const shippingChargeCollected = shippingChargeResult[0]?.total || 0;
  const courierChargeFromAPI = courierChargeResult[0]?.total || 0;
  const returnedPendingCharge = (returnedOrdersResult[0]?.total || 0) * -1; // Negative because it's a charge
  const purchaseAmountSoldItems = soldItemsResult[0]?.totalPurchaseAmount || 0;
  const purchaseUnits = soldItemsResult[0]?.totalUnits || 0;

  return {
    totalSalesGrandTotal,
    totalSalesOrdersCount: salesOrdersCount,
    shippingChargeCollected,
    shippingChargeOrdersCount: shippingOrdersCount,
    courierChargeFromAPI,
    courierChargeOtherExpense: 0, // This would need to be defined based on business logic
    returnedPendingCharge,
    returnedOrdersCount,
    purchaseAmountSoldItems,
    purchaseUnits,
  };
}

export async function calculateCourierSummary(
  filters: ReportSummaryFiltersType
): Promise<CourierCalculationData> {
  const { startDate, endDate } = getDateRange(filters);
  const dateField = getOrderDateFilter(filters.orderDateFilter);

  // Create date filter
  const dateFilter: any = {};
  if (dateField === "steadfast_sent_at") {
    dateFilter.steadfast_sent_at = {
      $gte: startDate,
      $lte: endDate,
      $ne: null,
    };
  } else {
    dateFilter.createdAt = {
      $gte: startDate,
      $lte: endDate,
    };
  }

  const [
    inCourierResult,
    inCourierOrdersCount,
    receivableResult,
    receivableOrdersCount,
    pendingReturnResult,
    pendingReturnOrdersCount,
    courierPurchaseAmount,
  ] = await Promise.all([
    // In courier amount
    OrderModel.aggregate([
      {
        $match: {
          ...dateFilter,
          order_status: "in_courier",
        },
      },
      { $group: { _id: null, total: { $sum: "$grand_total" } } },
    ]),

    // In courier orders count
    OrderModel.countDocuments({
      ...dateFilter,
      order_status: "in_courier",
    }),

    // Receivable/Delivered amount
    OrderModel.aggregate([
      {
        $match: {
          ...dateFilter,
          order_status: { $in: ["delivered", "completed"] },
        },
      },
      { $group: { _id: null, total: { $sum: "$grand_total" } } },
    ]),

    // Receivable orders count
    OrderModel.countDocuments({
      ...dateFilter,
      order_status: { $in: ["delivered", "completed"] },
    }),

    // Pending return amount
    OrderModel.aggregate([
      {
        $match: {
          ...dateFilter,
          order_status: "pending_return",
        },
      },
      { $group: { _id: null, total: { $sum: "$grand_total" } } },
    ]),

    // Pending return orders count
    OrderModel.countDocuments({
      ...dateFilter,
      order_status: "pending_return",
    }),

    // Purchase amount for courier and delivered orders
    OrderItemModel.aggregate([
      {
        $lookup: {
          from: "orders",
          localField: "order_id",
          foreignField: "_id",
          as: "order",
        },
      },
      {
        $unwind: "$order",
      },
      {
        $match: {
          [`order.${dateField}`]:
            dateField === "steadfast_sent_at"
              ? {
                  $gte: startDate,
                  $lte: endDate,
                  $ne: null,
                }
              : {
                  $gte: startDate,
                  $lte: endDate,
                },
          "order.order_status": {
            $in: ["in_courier", "delivered"],
          },
        },
      },
      {
        $lookup: {
          from: "purchaseitems",
          let: { variantId: "$product_variant_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$product_variant_id", "$$variantId"] },
              },
            },
            {
              $sort: { created_at: -1 },
            },
            {
              $limit: 1,
            },
          ],
          as: "latestPurchase",
        },
      },
      {
        $addFields: {
          purchasePrice: {
            $ifNull: [{ $arrayElemAt: ["$latestPurchase.unit_cost", 0] }, 0],
          },
        },
      },
      {
        $group: {
          _id: null,
          totalPurchaseAmount: {
            $sum: {
              $multiply: ["$quantity", "$purchasePrice"],
            },
          },
        },
      },
    ]),
  ]);

  const inCourierAmount = inCourierResult[0]?.total || 0;
  const receivableDeliveredAmount = receivableResult[0]?.total || 0;
  const pendingReturnAmount = pendingReturnResult[0]?.total || 0;
  const purchaseAmountSalesItems =
    courierPurchaseAmount[0]?.totalPurchaseAmount || 0;

  return {
    inCourierAmount,
    inCourierOrdersCount,
    receivableDeliveredAmount,
    receivableOrdersCount,
    pendingReturnAmount,
    pendingReturnOrdersCount,
    purchaseAmountSalesItems,
  };
}

export async function calculatePurchaseSummary(
  filters: ReportSummaryFiltersType
): Promise<PurchaseCalculationData> {
  const { startDate, endDate } = getDateRange(filters);

  const [
    totalProductPurchasedResult,
    totalPaymentResult,
    supplierDueResult,
    totalOtherCostResult,
  ] = await Promise.all([
    // Total product purchased (grand total)
    PurchaseModel.aggregate([
      {
        $match: {
          purchase_date: {
            $gte: startDate,
            $lte: endDate,
          },
        },
      },
      { $group: { _id: null, total: { $sum: "$grand_total" } } },
    ]),

    // Total payment to suppliers
    PurchaseModel.aggregate([
      {
        $match: {
          purchase_date: {
            $gte: startDate,
            $lte: endDate,
          },
        },
      },
      { $group: { _id: null, total: { $sum: "$supplier_paid_amount" } } },
    ]),

    // Supplier due (sum of supplier_due_now)
    PurchaseModel.aggregate([
      {
        $match: {
          purchase_date: {
            $gte: startDate,
            $lte: endDate,
          },
        },
      },
      { $group: { _id: null, total: { $sum: "$supplier_due_now" } } },
    ]),

    // Total other costs
    PurchaseModel.aggregate([
      {
        $match: {
          purchase_date: {
            $gte: startDate,
            $lte: endDate,
          },
        },
      },
      { $group: { _id: null, total: { $sum: "$other_cost" } } },
    ]),
  ]);

  return {
    totalProductPurchased: totalProductPurchasedResult[0]?.total || 0,
    totalPayment: totalPaymentResult[0]?.total || 0,
    supplierDue: supplierDueResult[0]?.total || 0,
    totalSupplierReturn: 0, // This might need to be implemented based on business logic
    totalOtherCost: totalOtherCostResult[0]?.total || 0,
  };
}

export async function calculateFailedOrderSummary(
  filters: ReportSummaryFiltersType
): Promise<FailedOrderCalculationData> {
  const { startDate, endDate } = getDateRange(filters);
  const dateField = getOrderDateFilter(filters.orderDateFilter);

  // Create date filter
  const dateFilter: any = {};
  if (dateField === "steadfast_sent_at") {
    dateFilter.steadfast_sent_at = {
      $gte: startDate,
      $lte: endDate,
      $ne: null,
    };
  } else {
    dateFilter.createdAt = {
      $gte: startDate,
      $lte: endDate,
    };
  }

  // Get orders that were originally failed but then recreated
  // This is business logic specific - assuming orders with certain statuses
  const [totalOrdersCount, completedDeliveredCount, canceledReturnedCount] =
    await Promise.all([
      // Total orders in the period
      OrderModel.countDocuments(dateFilter),

      // Completed + Delivered orders
      OrderModel.countDocuments({
        ...dateFilter,
        order_status: { $in: ["completed", "delivered"] },
      }),

      // Canceled + Returned + Pending Return + Damage orders
      OrderModel.countDocuments({
        ...dateFilter,
        order_status: {
          $in: ["cancelled", "returned", "pending_return", "demaged"],
        },
      }),
    ]);

  return {
    totalOrders: totalOrdersCount,
    completedDelivered: completedDeliveredCount,
    canceledReturned: canceledReturnedCount,
  };
}

export async function calculateIncomeExpense(
  filters: ReportSummaryFiltersType
): Promise<IncomeExpenseCalculationData> {
  const { startDate, endDate } = getDateRange(filters);

  const [otherIncomeResult, otherExpenseResult] = await Promise.all([
    // Other income
    IncomeModel.aggregate([
      {
        $match: {
          income_date: {
            $gte: startDate,
            $lte: endDate,
          },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),

    // Other expense
    ExpenseModel.aggregate([
      {
        $match: {
          expense_date: {
            $gte: startDate,
            $lte: endDate,
          },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
  ]);

  return {
    otherIncome: otherIncomeResult[0]?.total || 0,
    otherExpense: otherExpenseResult[0]?.total || 0,
  };
}
