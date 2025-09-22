import {
  ProfitLossSummary,
  SelectedProduct,
} from "@/features/admin/daily-profit-loss/types/profitLoss";
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const { date, products }: { date: string; products: SelectedProduct[] } =
      await request.json();

    // Calculate totals
    const totalRevenue = products.reduce(
      (sum, product) => sum + product.totalRevenue,
      0
    );
    const totalCost = products.reduce(
      (sum, product) => sum + product.totalCost,
      0
    );
    const totalProfit = totalRevenue - totalCost;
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
