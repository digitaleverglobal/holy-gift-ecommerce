import { SummaryCard } from "./SummaryCard";

interface TotalSummaryData {
  otherExpense: string;
  otherIncome: string;
  salesProfit: string;
  salesProfitUnits: string;
  netIncome: string;
}

interface TotalSummarySectionProps {
  data: TotalSummaryData;
}

export function TotalSummarySection({ data }: TotalSummarySectionProps) {
  const rows = [
    {
      type: "Other Expense",
      amount: data.otherExpense,
      className: "text-blue-600",
    },
    {
      type: "Other Income",
      amount: data.otherIncome,
      className: "text-blue-600",
    },
    {
      type: "Sales Profit",
      amount: data.salesProfit,
      className: "text-gray-900",
      orderCount: data.salesProfitUnits,
    },
    {
      type: "Net Income((Sales Profit + Other Income) - Expenses) on Sales Item",
      amount: data.netIncome,
      className: "text-gray-900 font-semibold",
    },
  ];

  return <SummaryCard title="Summary" rows={rows} />;
}
