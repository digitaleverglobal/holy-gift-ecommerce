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

  return (
    <div className="grid gap-4 md:grid-cols-4">
      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Income</CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {formatCurrency(summaryData.total_amount)}
          </div>
          <p className="text-xs text-muted-foreground">
            {summaryData.total_incomes} income
            {summaryData.total_incomes !== 1 ? "s" : ""}
          </p>
        </CardContent>
      </Card>
      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">This Month</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {formatCurrency(summaryData.current_month_amount)}
          </div>
          <p className="text-xs text-muted-foreground">
            {summaryData.current_month_incomes} income
            {summaryData.current_month_incomes !== 1 ? "s" : ""}
          </p>
        </CardContent>
      </Card>
      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Avg. per Income</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {summaryData.total_incomes > 0
              ? formatCurrency(
                  summaryData.total_amount / summaryData.total_incomes
                )
              : "$0.00"}
          </div>
        </CardContent>
      </Card>
      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Income Categories
          </CardTitle>
          <FileText className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{totalIncomePurposes ?? 0}</div>
          <p className="text-xs text-muted-foreground">Active purposes</p>
        </CardContent>
      </Card>
    </div>
  );
};

export default IncomesSummaryCard;
