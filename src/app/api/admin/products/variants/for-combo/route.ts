import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

/**
 * GET /api/admin/products/variants/for-combo
 *
 * Fetches product variants suitable for combo selection with intelligent filtering:
 * - If a product has only a base variant, show the base variant
 * - If a product has other variants, show only those variants (hide base)
 * - Exclude combo products (only single products)
 * - Only show active products
 */
export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty variants if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({
        variants: [],
        total: 0,
        limit: parseInt(new URL(request.url).searchParams.get("limit") || "50"),
        showing: 0,
      });
    }

    // Connect to database
    await connectToDatabase();

    const searchParams = new URL(request.url).searchParams;
    const search = searchParams.get("search");
    const limit = parseInt(searchParams.get("limit") || "50");
    const excludeId = searchParams.get("excludeId");

    // Step 1: Get all active single products
    const productFilter: any = {
      type: "single",
      status: "active",
    };

    if (excludeId) {
      productFilter._id = { $ne: excludeId };
    }

    // Add search functionality
    if (search) {
      productFilter.$or = [
        { title: { $regex: search, $options: "i" } },
        { SKU: { $regex: search, $options: "i" } },
      ];
    }

    const products = await ProductModel.find(productFilter)
      .select("_id title SKU")
      .lean();

    const productIds = products.map((p) => p._id);

    // Step 2: Get all variants for these products
    const allVariants = await ProductVariantModel.find({
      product_id: { $in: productIds },
    })
      .populate("product_id", "title SKU images slug")
      .sort({ created_at: -1 })
      .lean();

    // Step 3: Group variants by product_id
    const variantsByProduct = allVariants.reduce((acc, variant) => {
      const productId = variant.product_id._id.toString();
      if (!acc[productId]) {
        acc[productId] = [];
      }
      acc[productId].push(variant);
      return acc;
    }, {} as Record<string, any[]>);

    // Step 4: Apply intelligent filtering logic
    const selectedVariants: any[] = [];

    Object.entries(variantsByProduct).forEach(([productId, variants]) => {
      const baseVariant = variants.find((v) => v.variant_type === "base");
      const otherVariants = variants.filter((v) => v.variant_type !== "base");

      if (otherVariants.length > 0) {
        // Product has custom variants, show only those (hide base)
        selectedVariants.push(...otherVariants);
      } else if (baseVariant) {
        // Product has only base variant, show it
        selectedVariants.push(baseVariant);
      }
    });

    // Step 5: Limit results
    const limitedVariants = selectedVariants.slice(0, limit);

    // Step 6: Fetch variant attributes for all variants
    const variantIds = limitedVariants.map((v) => v._id);

    const variantAttributes = await VariantAttributeModel.find({
      variant_id: { $in: variantIds },
    })
      .populate("attribute_id", "attribute_name")
      .populate("attribute_item_id", "item_name")
      .lean();

    // Group attributes by variant_id
    const attributesByVariant = variantAttributes.reduce((acc, attr) => {
      const variantId = attr.variant_id.toString();
      if (!acc[variantId]) {
        acc[variantId] = [];
      }
      acc[variantId].push(attr);
      return acc;
    }, {} as Record<string, any[]>);

    // Step 7: Format response with attribute information
    const formattedVariants = limitedVariants.map((variant) => {
      const product = variant.product_id;
      const attributes = attributesByVariant[variant._id.toString()] || [];

      // Build display name from attributes
      let display_name = product.title;
      if (variant.variant_type === "variant") {
        if (attributes.length > 0) {
          // Has attributes - show them
          const attributeText = attributes
            .map((attr) => {
              const itemName = attr.attribute_item_id?.item_name;
              console.log("🏷️ Mapping attribute:", {
                variant_id: variant._id.toString(),
                attr: attr,
                item_name: itemName,
              });
              return itemName;
            })
            .filter(Boolean)
            .join(", ");

          console.log("✅ Final attribute text:", {
            variant_id: variant._id.toString(),
            attributeText,
            isEmpty: !attributeText,
          });

          if (attributeText) {
            display_name = `${product.title} - ${attributeText}`;
          } else {
            // Fallback to SKU if attributes exist but have no item names
            display_name = `${product.title} - ${variant.SKU}`;
          }
        } else {
          // No attributes found - fallback to SKU to differentiate variants
          display_name = `${product.title} - ${variant.SKU}`;
          console.log("⚠️ Variant has no attributes, using SKU:", {
            variant_id: variant._id.toString(),
            sku: variant.SKU,
          });
        }
      }

      console.log("📝 Final display_name:", {
        variant_id: variant._id.toString(),
        display_name,
      });

      return {
        _id: variant._id,
        SKU: variant.SKU,
        regular_price: variant.regular_price,
        special_price: variant.special_price,
        stock: variant.stock,
        variant_type: variant.variant_type,
        barcode: variant.barcode,
        product_id: {
          _id: product._id,
          title: product.title,
          SKU: product.SKU,
          images: product.images || [],
          slug: product.slug,
        },
        attributes: attributes.map((attr) => ({
          attribute_name: attr.attribute_id?.attribute_name,
          attribute_item_name: attr.attribute_item_id?.item_name,
        })),
        display_name,
      };
    });

    return createSuccessResponse({
      variants: formattedVariants,
      total: selectedVariants.length,
      limit,
      showing: formattedVariants.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
