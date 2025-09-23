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
    }: {
      date: string;
      products: SelectedProduct[];
      marketingSpends: number;
      otherExpenses: number;
    } = await request.json();

    // Calculate totals
    const totalRevenue = products.reduce(
      (sum, product) => sum + product.totalRevenue,
      0
    );
    const totalCost =
      products.reduce((sum, product) => sum + product.totalCost, 0) +
      marketingSpends +
      otherExpenses;
    const totalProfit =
      totalRevenue - totalCost - marketingSpends - otherExpenses;
    const profitMargin =
      totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    const summary: ProfitLossSummary = {
      date,
      totalProducts: products.length,
      totalRevenue,
      totalCost,
      totalProfit,
      profitMargin,
      products,
      marketingSpends,
      otherExpenses,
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
