import { SummaryCard } from "./SummaryCard";

interface SalesAmountData {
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

interface SalesAmountSectionProps {
  data: SalesAmountData;
}

export function SalesAmountSection({ data }: SalesAmountSectionProps) {
  const rows = [
    {
      type: "Total Sales Grand Total",
      amount: data.totalSalesGrandTotal,
      className: "text-gray-900 font-medium",
      hasTooltip: true,
      tooltipContent: "Grand total of all sales",
      orderCount: data.totalSalesOrders,
    },
    {
      type: "Shipping Charge Collected from Customer",
      amount: data.shippingChargeCollected,
      className: "text-green-600",
      hasTooltip: true,
      tooltipContent: "Total shipping charges collected",
      orderCount: data.shippingChargeOrders,
    },
    {
      type: "Order Total with Collected Shipping Charge",
      amount: data.orderTotalWithShipping,
      className: "text-gray-900 font-semibold",
      orderCount: data.orderTotalOrders,
    },
    {
      type: "Courier Charge From API",
      amount: data.courierChargeFromAPI,
      className: "text-orange-600",
      orderCount: data.courierAPIOrders,
    },
    // {
    //   type: "Courier Charge Other Expense",
    //   amount: data.courierChargeOtherExpense,
    //   className: "text-orange-600",
    // },
    {
      type: "Returned/Pending Return & Damage Orders Courier Charge",
      amount: data.returnedPendingCharge,
      className: "text-orange-600",
      hasTooltip: true,
      tooltipContent: "Charges for returned and damaged orders",
      orderCount: data.returnedOrders,
    },
    {
      type: "Total Courier Charge",
      amount: data.totalCourierCharge,
      className: "text-orange-600 font-medium",
    },
    {
      type: "After Reducing Courier Charge",
      amount: data.afterReducingCourierCharge,
      className: "text-gray-900 font-semibold",
    },
    {
      type: "Purchase Amount of Sold Items",
      amount: data.purchaseAmountSoldItems,
      className: "text-orange-600",
      hasTooltip: true,
      tooltipContent: "Total purchase cost of sold items",
      orderCount: data.purchaseUnits,
    },
    {
      type: "Profit/Loss",
      amount: data.profitLoss,
      className: "text-gray-900 font-bold",
      orderCount: data.profitLossUnits,
    },
  ];

  return (
    <SummaryCard
      title="Sales Amount"
      subtitle="(Only In Courier, Delivered & Completed)"
      rows={rows}
    />
  );
}
