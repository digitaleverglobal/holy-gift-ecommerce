"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/utils/formatCurrency";
import { Calendar, DollarSign, FileText, TrendingDown } from "lucide-react";
import React, { use } from "react";
import { ExpenseSummaryResponse } from "../types/expense.types";

const ExpensesSummaryCard = ({
  expenseSummaryResponse,
  totalExpensePurposes,
}: {
  expenseSummaryResponse: Promise<ExpenseSummaryResponse>;
  totalExpensePurposes: number;
}) => {
  const summary = use(expenseSummaryResponse);
  const summaryData = summary.data;

  // Use filtered data if date filter is applied, otherwise use total data
  const displayTotalAmount = summaryData.has_date_filter
    ? summaryData.filtered_amount
    : summaryData.total_amount;
  const displayTotalExpenses = summaryData.has_date_filter
    ? summaryData.filtered_expenses ?? 0
    : summaryData.total_expenses;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="border-l-4 border-l-red-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {summaryData.has_date_filter
              ? "Filtered Expenses"
              : "Total Expenses"}
          </CardTitle>
          <TrendingDown className="h-4 w-4 text-red-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">
            {formatCurrency(displayTotalAmount)}
          </div>
          <p className="text-xs text-muted-foreground">
            {displayTotalExpenses} expense
            {displayTotalExpenses !== 1 ? "s" : ""}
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
            {summaryData.current_month_expenses} expense
            {summaryData.current_month_expenses !== 1 ? "s" : ""}
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-orange-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {summaryData.has_date_filter ? "Filtered Avg." : "Avg. per Expense"}
          </CardTitle>
          <DollarSign className="h-4 w-4 text-orange-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-600">
            {displayTotalExpenses > 0
              ? formatCurrency(displayTotalAmount / displayTotalExpenses)
              : "$0.00"}
          </div>
          <p className="text-xs text-muted-foreground">
            Average expense per transaction
            {summaryData.has_date_filter && " (in range)"}
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-purple-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Expense Purpose</CardTitle>
          <FileText className="h-4 w-4 text-purple-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-purple-600">
            {totalExpensePurposes}
          </div>
          <p className="text-xs text-muted-foreground">
            Active expense purposes
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default ExpensesSummaryCard;
