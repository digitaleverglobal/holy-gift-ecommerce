import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { CampaignModel } from "@/features/admin/campaigns/schema/campaign.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const productSlug = searchParams.get("productSlug");

    if (!productSlug) {
      return NextResponse.json(
        { success: false, message: "Product slug is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Find the product by slug
    const product = await ProductModel.findOne({ slug: productSlug }).lean();

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found" },
        { status: 404 }
      );
    }

    // Find product variants for this product
    const variants = await ProductVariantModel.find({
      product_id: (product as any)._id,
    }).lean();

    if (!variants || variants.length === 0) {
      return NextResponse.json(
        { success: false, message: "No variants found" },
        { status: 404 }
      );
    }

    const variantIds = variants.map((v) => v._id);

    // Find active campaign containing any of these variants
    const campaign = await CampaignModel.findOne({
      product_variants: { $in: variantIds },
      status: "active",
      ending_date: { $gt: new Date() },
    })
      .sort({ created_at: -1 })
      .lean();

    if (!campaign) {
      return NextResponse.json(
        { success: false, message: "No active campaign found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      campaignSlug: (campaign as any).slug,
    });
  } catch (error) {
    console.error("Error fetching campaign slug:", error);
    return NextResponse.json(
      { success: false, message: "Internal server error" },
      { status: 500 }
    );
  }
}
