import type { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

/**
 * GET /api/admin/ivr/echoreach/product-voice-search?q=<query>
 * Search products by name and return them with their variants
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return Response.json({ success: true, data: [] });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";

    const filter = q
      ? { title: { $regex: q, $options: "i" } }
      : {};

    const products = await ProductModel.find(filter)
      .select("_id title")
      .limit(20)
      .lean();

    const productIds = products.map((p) => p._id);
    const variants = await ProductVariantModel.find({ product_id: { $in: productIds } })
      .select("_id product_id SKU variant_type")
      .lean();

    const variantsByProduct = new Map<string, typeof variants>();
    for (const v of variants) {
      const key = v.product_id.toString();
      if (!variantsByProduct.has(key)) variantsByProduct.set(key, []);
      variantsByProduct.get(key)!.push(v);
    }

    const result = products.map((p) => ({
      _id: p._id,
      name: p.title,
      variants: (variantsByProduct.get(p._id.toString()) || []).map((v) => ({
        _id: v._id,
        label: v.SKU,
        variant_type: v.variant_type,
      })),
    }));

    return Response.json({ success: true, data: result });
  } catch (error) {
    return handleApiError(error);
  }
}
