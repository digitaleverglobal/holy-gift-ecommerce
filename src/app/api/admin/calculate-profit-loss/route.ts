import {
  ProfitLossSummary,
  SelectedProduct,
} from "@/features/admin/daily-profit-loss/types/profitLoss";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const {
      date,
      products,
      marketingSpends = 0,
      otherExpenses = 0,
      returnPercentage = 0,
    }: {
      date: string;
      products: SelectedProduct[];
      marketingSpends: number;
      otherExpenses: number;
      returnPercentage: number;
    } = await request.json();

    // Calculate totals
    const totalRevenue = products.reduce(
      (sum, product) => sum + product.totalRevenue,
      0
    );

    // Calculate return amount based on return percentage
    const returnAmount = (totalRevenue * returnPercentage) / 100;
    const adjustedRevenue = totalRevenue - returnAmount;

    const totalCost =
      products.reduce((sum, product) => sum + product.totalCost, 0) +
      marketingSpends +
      otherExpenses;

    // Calculate profit based on adjusted revenue (after returns)
    const totalProfit = adjustedRevenue - totalCost;
    const profitMargin =
      adjustedRevenue > 0 ? (totalProfit / adjustedRevenue) * 100 : 0;

    const summary: ProfitLossSummary = {
      date,
      totalProducts: products.length,
      totalRevenue,
      adjustedRevenue,
      returnAmount,
      totalCost,
      totalProfit,
      profitMargin,
      products,
      marketingSpends,
      otherExpenses,
      returnPercentage,
    };

    return NextResponse.json({
      success: true,
      data: summary,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: "Failed to calculate profit/loss" },
      { status: 500 }
    );
  }
}
