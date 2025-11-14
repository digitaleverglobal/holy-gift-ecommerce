"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/utils/formatCurrency";
import { Calendar, DollarSign, Wallet, Calculator } from "lucide-react";
import React, { use } from "react";
import { CashInHandSummaryResponse } from "../types/cash-in-hand.types";

const CashInHandSummaryCard = ({
  cashInHandSummaryResponse,
}: {
  cashInHandSummaryResponse: Promise<CashInHandSummaryResponse>;
}) => {
  const summary = use(cashInHandSummaryResponse);
  const summaryData = summary.data;

  // Use filtered data if date filter is applied, otherwise use total data
  const displayTotalAmount = summaryData.has_date_filter
    ? summaryData.filtered_amount
    : summaryData.total_amount;
  const displayTotalCashInHand = summaryData.has_date_filter
    ? summaryData.filtered_cash_in_hand ?? 0
    : summaryData.total_cash_in_hand;
  const displayCalculatedBalance = summaryData.has_date_filter
    ? summaryData.filtered_calculated_balance ?? 0
    : summaryData.calculated_balance;

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card className="border-l-4 border-l-green-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {summaryData.has_date_filter ? "Filtered Cash" : "Cash In Hand"}
          </CardTitle>
          <Wallet className="h-4 w-4 text-green-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-green-600">
            {formatCurrency(displayTotalAmount)}
          </div>
          <p className="text-xs text-muted-foreground">
            {displayTotalCashInHand} record
            {displayTotalCashInHand !== 1 ? "s" : ""}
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
            {summaryData.current_month_cash_in_hand} record
            {summaryData.current_month_cash_in_hand !== 1 ? "s" : ""}
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-purple-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {summaryData.has_date_filter
              ? "Filtered Balance"
              : "Calculated Balance"}
          </CardTitle>
          <Calculator className="h-4 w-4 text-purple-500" />
        </CardHeader>
        <CardContent>
          <div
            className={`text-2xl font-bold ${
              displayCalculatedBalance >= 0 ? "text-green-600" : "text-red-600"
            }`}
          >
            {formatCurrency(displayCalculatedBalance)}
          </div>
          <p className="text-xs text-muted-foreground">
            Cash + Incomes - Expenses
            {summaryData.has_date_filter && " (in range)"}
          </p>
        </CardContent>
      </Card>

      <Card className="border-l-4 border-l-orange-500 cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            {summaryData.has_date_filter ? "Filtered Avg." : "Avg. per Record"}
          </CardTitle>
          <DollarSign className="h-4 w-4 text-orange-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold text-orange-600">
            {displayTotalCashInHand > 0
              ? formatCurrency(displayTotalAmount / displayTotalCashInHand)
              : "$0.00"}
          </div>
          <p className="text-xs text-muted-foreground">
            Average cash per record
            {summaryData.has_date_filter && " (in range)"}
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default CashInHandSummaryCard;
