"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/utils/formatCurrency";
import { Calendar, DollarSign, FileText, TrendingUp } from "lucide-react";
import React, { use } from "react";
import { IncomeSummaryResponse } from "../types/income.types";

const IncomesSummaryCard = ({
  incomesSummaryResponse,
  totalIncomePurposes,
}: {
  incomesSummaryResponse: Promise<IncomeSummaryResponse>;
  totalIncomePurposes: number;
}) => {
  const summary = use(incomesSummaryResponse);
  const summaryData = summary.data;

  // Use filtered data if date filter is applied, otherwise use total data
  const displayTotalAmount = summaryData.has_date_filter
    ? summaryData.filtered_amount
    : summaryData.total_amount;
  const displayTotalIncomes = summaryData.has_date_filter
    ? summaryData.filtered_incomes ?? 0
    : summaryData.total_incomes;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="border-l-4 border-l-green-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {summaryData.has_date_filter ? "Filtered Income" : "Total Income"}
          </CardTitle>
          <TrendingUp className="h-4 w-4 text-green-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {formatCurrency(displayTotalAmount)}
          </div>
          <p className="text-xs text-muted-foreground">
            {displayTotalIncomes} income
            {displayTotalIncomes !== 1 ? "s" : ""}
            {summaryData.has_date_filter && " (in date range)"}
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-blue-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">This Month</CardTitle>
          <Calendar className="h-4 w-4 text-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-blue-600">
            {formatCurrency(summaryData.current_month_amount)}
          </div>
          <p className="text-xs text-muted-foreground">
            {summaryData.current_month_incomes} income
            {summaryData.current_month_incomes !== 1 ? "s" : ""}
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-orange-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {summaryData.has_date_filter ? "Filtered Avg." : "Avg. per Income"}
          </CardTitle>
          <DollarSign className="h-4 w-4 text-orange-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-600">
            {displayTotalIncomes > 0
              ? formatCurrency(displayTotalAmount / displayTotalIncomes)
              : "$0.00"}
          </div>
          <p className="text-xs text-muted-foreground">
            Average income per transaction
            {summaryData.has_date_filter && " (in range)"}
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-purple-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Income Categories
          </CardTitle>
          <FileText className="h-4 w-4 text-purple-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-600">
            {totalIncomePurposes ?? 0}
          </div>
          <p className="text-xs text-muted-foreground">
            Active income purposes
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default IncomesSummaryCard;
