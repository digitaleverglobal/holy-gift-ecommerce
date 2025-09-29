import { SummaryCard } from "./SummaryCard";

interface PurchaseSummaryData {
  totalProductPurchased: string;
  totalPayment: string;
  supplierDue: string;
  totalSupplierReturn: string;
  totalOtherCost: string;
}

interface PurchaseSummarySectionProps {
  data: PurchaseSummaryData;
}

export function PurchaseSummarySection({ data }: PurchaseSummarySectionProps) {
  const rows = [
    {
      type: "Total Product Purchased",
      amount: data.totalProductPurchased,
      className: "text-blue-600",
    },
    {
      type: "Total Payment",
      amount: data.totalPayment,
      className: "text-blue-600",
    },
    {
      type: "Supplier Due",
      amount: data.supplierDue,
      className: "text-blue-600",
    },
    {
      type: "Total Supplier Return",
      amount: data.totalSupplierReturn,
      className: "text-blue-600",
    },
    {
      type: "Total Other Cost",
      amount: data.totalOtherCost,
      className: "text-blue-600",
    },
  ];

  return <SummaryCard title="Purchase Summary" rows={rows} />;
}
