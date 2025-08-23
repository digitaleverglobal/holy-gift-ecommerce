import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type Summary = {
  totalRevenue: number;
  totalShipping: number;
  totalDiscount: number;
  grandTotal: number;
  totalPaid: number;
  totalDue: number;
  averageOrderValue: number;
};

export default function FinancialSummary({ summary }: { summary: Summary }) {
  const items = [
    { label: "Product Total", value: `$${summary.totalRevenue.toFixed(2)}` },
    { label: "Shipping Total", value: `$${summary.totalShipping.toFixed(2)}` },
    { label: "Discount Total", value: `$${summary.totalDiscount.toFixed(2)}` },
    { label: "Grand Total", value: `$${summary.grandTotal.toFixed(2)}` },
    { label: "Paid Total", value: `$${summary.totalPaid.toFixed(2)}` },
    { label: "Due Total", value: `$${summary.totalDue.toFixed(2)}` },
    {
      label: "Avg Order Value",
      value: `$${summary.averageOrderValue.toFixed(2)}`,
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Financial Summary</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {items.map((item) => (
            <div key={item.label} className="space-y-1">
              <p className="text-sm text-muted-foreground">{item.label}</p>
              <p className="text-lg font-bold">{item.value}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
