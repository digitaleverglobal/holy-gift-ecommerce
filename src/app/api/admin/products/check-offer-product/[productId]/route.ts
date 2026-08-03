import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { ensureModelsRegistered } from "@/database/models";
import { StatusCodes } from "http-status-codes";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json({
        success: true,
        data: { products: [] },
      });
    }

    await connectToDatabase();
    const { ProductModel } = ensureModelsRegistered();

    const { productId } = await params;

    // Find all products that have this product in their offer_products.products array
    const productsUsingAsOffer = await ProductModel.find({
      "offer_products.products": productId,
    }).select("_id title SKU");

    return NextResponse.json({
      success: true,
      data: {
        products: productsUsingAsOffer,
      },
    });
  } catch (error) {
    console.error("Error checking offer product usage:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to check offer product usage",
      },
      { status: StatusCodes.INTERNAL_SERVER_ERROR }
    );
  }
}
