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
  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
          <TrendingDown className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">
            {formatCurrency(summaryData.total_amount)}
          </div>
          <p className="text-xs text-muted-foreground">
            {summaryData.total_expenses} expense
            {summaryData.total_expenses !== 1 ? "s" : ""}
          </p>
        </CardContent>
      </Card>
      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">This Month</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-red-600">
            {formatCurrency(summaryData.current_month_amount)}
          </div>
          <p className="text-xs text-muted-foreground">
            {summaryData.current_month_expenses} expense
            {summaryData.current_month_expenses !== 1 ? "s" : ""}
          </p>
        </CardContent>
      </Card>
      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Avg. per Expense
          </CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {summaryData.total_expenses > 0
              ? formatCurrency(
                  summaryData.total_amount / summaryData.total_expenses
                )
              : "$0.00"}
          </div>
        </CardContent>
      </Card>
      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Expense Categories
          </CardTitle>
          <FileText className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalExpensePurposes}</div>
          <p className="text-xs text-muted-foreground">Active purposes</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default ExpensesSummaryCard;
