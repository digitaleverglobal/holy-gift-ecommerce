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
      className: "text-[#333333]",
    },
    {
      type: "Total Payment",
      amount: data.totalPayment,
      className: "text-[#333333]",
    },
    {
      type: "Supplier Due",
      amount: data.supplierDue,
      className: "text-[#333333]",
    },
    {
      type: "Total Supplier Return",
      amount: data.totalSupplierReturn,
      className: "text-[#333333]",
    },
    {
      type: "Total Other Cost",
      amount: data.totalOtherCost,
      className: "text-[#333333]",
    },
  ];

  return <SummaryCard title="Purchase Summary" rows={rows} />;
}
