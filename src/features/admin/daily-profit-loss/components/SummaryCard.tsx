"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Download,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
} from "lucide-react";
import { ProfitLossSummary } from "../types/profitLoss";

interface SummaryCardProps {
  summary: ProfitLossSummary | null;
  onDownloadPDF: () => void;
  isCalculating: boolean;
}

export function SummaryCard({
  summary,
  onDownloadPDF,
  isCalculating,
}: SummaryCardProps) {
  if (!summary) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <p className="text-muted-foreground">
            Add products and click calculate to see summary
          </p>
        </CardContent>
      </Card>
    );
  }

  const isProfit = summary.totalProfit >= 0;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          {isProfit ? (
            <TrendingUp className="h-5 w-5 text-green-600" />
          ) : (
            <TrendingDown className="h-5 w-5 text-red-600" />
          )}
          Daily Summary - {new Date(summary.date).toLocaleDateString()}
        </CardTitle>
        <Button
          onClick={onDownloadPDF}
          disabled={isCalculating}
          size="sm"
          className="flex items-center gap-2"
        >
          <Download className="h-4 w-4" />
          Download PDF
        </Button>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <Package className="h-5 w-5 text-blue-600" />
              <span className="text-sm font-medium text-blue-800">
                Products
              </span>
            </div>
            <p className="text-2xl font-bold text-blue-900">
              {summary.totalProducts}
            </p>
          </div>

          <div className="bg-green-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="h-5 w-5 text-green-600" />
              <span className="text-sm font-medium text-green-800">
                Revenue
              </span>
            </div>
            <p className="text-2xl font-bold text-green-900">
              ${summary.totalRevenue.toFixed(2)}
            </p>
          </div>

          <div className="bg-orange-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 mb-2">
              <DollarSign className="h-5 w-5 text-orange-600" />
              <span className="text-sm font-medium text-orange-800">Cost</span>
            </div>
            <p className="text-2xl font-bold text-orange-900">
              ${summary.totalCost.toFixed(2)}
            </p>
          </div>

          <div
            className={`p-4 rounded-lg ${isProfit ? "bg-green-50" : "bg-red-50"}`}
          >
            <div className="flex items-center gap-2 mb-2">
              {isProfit ? (
                <TrendingUp className="h-5 w-5 text-green-600" />
              ) : (
                <TrendingDown className="h-5 w-5 text-red-600" />
              )}
              <span
                className={`text-sm font-medium ${isProfit ? "text-green-800" : "text-red-800"}`}
              >
                {isProfit ? "Profit" : "Loss"}
              </span>
            </div>
            <p
              className={`text-2xl font-bold ${isProfit ? "text-green-900" : "text-red-900"}`}
            >
              ${Math.abs(summary.totalProfit).toFixed(2)}
            </p>
          </div>
        </div>

        <div className="border-t pt-4">
          <div className="flex justify-between items-center">
            <span className="text-sm text-muted-foreground">Profit Margin</span>
            <span
              className={`font-medium ${isProfit ? "text-green-600" : "text-red-600"}`}
            >
              {summary.profitMargin.toFixed(2)}%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
