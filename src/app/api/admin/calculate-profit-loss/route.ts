import {
  ProfitLossSummary,
  SelectedProduct,
} from "@/features/admin/daily-profit-loss/types/profitLoss";
import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { DailyProfitLossModel } from "@/features/admin/daily-profit-loss/schema/dailyLossProfitSchema";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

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

<<<<<<< HEAD
    // Calculate totals
    const totalRevenue = products.reduce(
=======
    // Calculate per-product return amounts (each product has its own return rate applied)
    const productsWithReturn = products.map((p) => ({
      ...p,
      returnAmount: (p.totalRevenue * returnPercentage) / 100,
    }));

    const totalRevenue = productsWithReturn.reduce(
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
      (sum, product) => sum + product.totalRevenue,
      0
    );

<<<<<<< HEAD
    // Calculate return amount based on return percentage
    const returnAmount = (totalRevenue * returnPercentage) / 100;
    const adjustedRevenue = totalRevenue - returnAmount;

    const totalCost =
      products.reduce((sum, product) => sum + product.totalCost, 0) +
      marketingSpends +
      otherExpenses;
=======
    // Total return = sum of each product's return amount
    const returnAmount = productsWithReturn.reduce(
      (sum, p) => sum + p.returnAmount,
      0
    );
    const adjustedRevenue = totalRevenue - returnAmount;

    const productCosts = productsWithReturn.reduce(
      (sum, product) => sum + product.totalCost,
      0
    );
    const totalCost = productCosts + marketingSpends + otherExpenses;
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f

    // Calculate profit based on adjusted revenue (after returns)
    const totalProfit = adjustedRevenue - totalCost;
    const profitMargin =
      adjustedRevenue > 0 ? (totalProfit / adjustedRevenue) * 100 : 0;

    const summary: ProfitLossSummary = {
      date,
<<<<<<< HEAD
      totalProducts: products.length,
=======
      totalProducts: productsWithReturn.length,
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
      totalRevenue,
      adjustedRevenue,
      returnAmount,
      totalCost,
      totalProfit,
      profitMargin,
<<<<<<< HEAD
      products,
=======
      products: productsWithReturn,
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
      marketingSpends,
      otherExpenses,
      returnPercentage,
    };

    // Save to database
    await connectToDatabase();

    // Check if a record already exists for this date and user
    const existingRecord = await DailyProfitLossModel.findOne({
      date: {
        $gte: new Date(new Date(date).setHours(0, 0, 0, 0)),
        $lt: new Date(new Date(date).setHours(23, 59, 59, 999)),
      },
      created_by: session.user._id,
    });

    // If exists, delete it first
    if (existingRecord) {
      await DailyProfitLossModel.findByIdAndDelete(existingRecord._id);
    }

    // Create new record
    const dailyProfitLoss = await DailyProfitLossModel.create({
      date: new Date(date),
      totalProducts: products.length,
      totalRevenue,
      adjustedRevenue,
      returnAmount,
      totalCost,
      totalProfit,
      profitMargin,
      marketingSpends,
      otherExpenses,
      returnPercentage,
<<<<<<< HEAD
      products: products.map((p) => ({
=======
      products: productsWithReturn.map((p) => ({
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
        _id: p._id,
        title: p.title || p.product_id?.title || "Unknown",
        SKU: p.SKU,
        special_price: p.special_price,
        costPrice: p.costPrice,
        unitsSold: p.unitsSold,
        totalRevenue: p.totalRevenue,
        totalCost: p.totalCost,
        profit: p.profit,
<<<<<<< HEAD
=======
        returnAmount: p.returnAmount,
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
      })),
      created_by: session.user._id,
    });

    return NextResponse.json({
      success: true,
      data: summary,
      savedRecord: dailyProfitLoss,
      message: existingRecord
        ? "Profit/Loss updated successfully (previous record replaced)"
        : "Profit/Loss calculated and saved successfully",
    });
  } catch (error) {
    console.error("Error calculating profit/loss:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to calculate profit/loss",
      },
      { status: 500 }
    );
  }
}
