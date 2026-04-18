import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { CouponModel } from "@/features/admin/coupons/schema/coupon.schema";
import { ensureModelsRegistered } from "@/database/models";
import { z } from "zod";
import mongoose from "mongoose";
import type { ICoupon } from "@/features/admin/coupons/types/coupon.types";

interface CartItem {
  product_id: string;
  category_id?: string;
  category_ids?: string[];
  brand_id?: string;
  quantity: number;
  price: number;
  product_name?: string;
}

// Validation schema for coupon validation
const validateCouponSchema = z.object({
  coupon_code: z.string().min(1, "Coupon code is required"),
  // New: items array for product/category validation
  items: z
    .array(
      z.object({
        product_id: z.string().min(1, "Product ID is required"),
        category_id: z.string().optional(),
        category_ids: z.array(z.string()).optional(),
        brand_id: z.string().optional(),
        quantity: z.number().min(1),
        price: z.number().min(0),
      })
    )
    .optional(),
  // For backward compatibility
  order_total: z.number().min(0, "Order total must be non-negative").optional(),
});

// Helper function to get all category IDs including ancestors
function getAllCategoryIds(
  categoryId: string,
  categoryMap: Map<string, { _id: string; parent_category?: string | null }>
): string[] {
  const ids: string[] = [categoryId];
  let currentCategory = categoryMap.get(categoryId);

  while (currentCategory?.parent_category) {
    const parentId =
      typeof currentCategory.parent_category === "string"
        ? currentCategory.parent_category
        : (currentCategory.parent_category as any)?.toString();

    if (!parentId) break;

    ids.push(parentId);
    currentCategory = categoryMap.get(parentId);
  }

  return ids;
}

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const validation = validateCouponSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          valid: false,
          error: {
            message: "Invalid input",
            details: validation.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const { coupon_code, items, order_total } = validation.data;

    // Find the coupon by code (case insensitive) and populate references
    const coupon = await CouponModel.findOne({
      coupon_code: coupon_code.toUpperCase().trim(),
    })
      .populate("applicable_products", "title")
      .populate("applicable_categories", "title parent_category")
      .populate("excluded_categories", "title parent_category")
      .populate("excluded_brands", "title")
      .lean()
      .exec();

    if (!coupon) {
      return NextResponse.json({
        success: false,
        valid: false,
        message: "Invalid coupon code",
      });
    }

    // Type assertion for the coupon document
    const couponData = coupon as unknown as ICoupon & {
      applicable_products?: Array<{ _id: { toString(): string }; title: string }>;
      applicable_categories?: Array<{ _id: { toString(): string }; title: string; parent_category?: { toString(): string } }>;
      excluded_categories?: Array<{ _id: { toString(): string }; title: string; parent_category?: { toString(): string } }>;
      excluded_brands?: Array<{ _id: { toString(): string }; title: string }>;
      minimum_purchase?: number;
    };

    // Check if coupon is expired
    const now = new Date();
    if (couponData.expiry_date < now) {
      return NextResponse.json({
        success: false,
        valid: false,
        message: "This coupon has expired",
      });
    }

    // Check if coupon usage limit is reached
    if (couponData.used_count >= couponData.maximum_use) {
      return NextResponse.json({
        success: false,
        valid: false,
        message: "This coupon has reached its maximum usage limit",
      });
    }

    // Check coupon status
    if (couponData.status !== "active") {
      return NextResponse.json({
        success: false,
        valid: false,
        message: "This coupon is not currently active",
      });
    }

    const applicableType = couponData.applicable_type || "all";
    const minimumPurchase = couponData.minimum_purchase || 0;

    // If items are provided, validate and calculate discount per item
    if (items && items.length > 0) {
      const { ProductModel } = ensureModelsRegistered();

      // Get product IDs from cart items
      const productIds = items.map((item) => new mongoose.Types.ObjectId(item.product_id));

      // Fetch products to get their category and brand information
      const products = await ProductModel.find({
        _id: { $in: productIds },
      })
        .select("title category_id brand")
        .lean()
        .exec();

      // Create a map for quick lookup
      const productMap = new Map(
        products.map((p: any) => [
          p._id.toString(),
          {
            title: p.title,
            category_id: p.category_id?.toString(),
            brand_id: p.brand?.toString(),
          },
        ])
      );

      // Fetch all categories for hierarchy check - needed for both applicable categories AND excluded categories
      let categoryMap = new Map<string, { _id: string; parent_category?: string | null }>();
      const { default: CategoryModel } = await import(
        "@/features/admin/categories/schema/categorySchema"
      );
      const categories = await CategoryModel.find({})
        .select("_id title parent_category")
        .lean()
        .exec();
      categoryMap = new Map(
        categories.map((c: any) => [
          c._id.toString(),
          { _id: c._id.toString(), parent_category: c.parent_category?.toString() },
        ])
      );

      // Convert applicable_products and applicable_categories to string arrays
      const applicableProductIds = (couponData.applicable_products || []).map((p) =>
        p._id.toString()
      );
      const applicableCategoryIds = (couponData.applicable_categories || []).map((c) =>
        c._id.toString()
      );
      // Convert excluded_categories and excluded_brands to string arrays
      const excludedCategoryIds = (couponData.excluded_categories || []).map((c) =>
        c._id.toString()
      );
      const excludedBrandIds = (couponData.excluded_brands || []).map((b) =>
        b._id.toString()
      );

      // Separate eligible and non-eligible items
      const eligibleItems: CartItem[] = [];
      const nonEligibleItems: CartItem[] = [];

      for (const item of items) {
        const product = productMap.get(item.product_id);
        let isEligible = false;
        let isExcluded = false;

        // Check if product is in excluded brands
        if (excludedBrandIds.length > 0 && product?.brand_id) {
          if (excludedBrandIds.includes(product.brand_id)) {
            isExcluded = true;
          }
        }

        // Check if product is in excluded categories (including parent categories)
        if (!isExcluded && excludedCategoryIds.length > 0 && product?.category_id) {
          const allCategoryIds = getAllCategoryIds(product.category_id, categoryMap);
          if (allCategoryIds.some((id) => excludedCategoryIds.includes(id))) {
            isExcluded = true;
          }
        }

        // If not excluded, check normal eligibility
        if (!isExcluded) {
          if (applicableType === "all") {
            isEligible = true;
          } else if (applicableType === "products") {
            isEligible = applicableProductIds.includes(item.product_id);
          } else if (applicableType === "categories") {
            // Check if product's category (including parent categories) matches
            if (product?.category_id) {
              const allCategoryIds = getAllCategoryIds(product.category_id, categoryMap);
              isEligible = allCategoryIds.some((id) => applicableCategoryIds.includes(id));
            }
          }
        }

        const enrichedItem: CartItem = {
          ...item,
          product_name: product?.title,
          brand_id: product?.brand_id,
        };

        if (isEligible) {
          eligibleItems.push(enrichedItem);
        } else {
          nonEligibleItems.push(enrichedItem);
        }
      }

      const eligibleSubtotal = eligibleItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );
      const nonEligibleSubtotal = nonEligibleItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );

      // Calculate total cart subtotal
      const totalSubtotal = eligibleSubtotal + nonEligibleSubtotal;

      // Check minimum purchase requirement (based on total cart subtotal)
      if (minimumPurchase > 0 && totalSubtotal < minimumPurchase) {
        return NextResponse.json({
          success: false,
          valid: false,
          message: `This coupon requires a minimum purchase of ৳${minimumPurchase}. Your current subtotal is ৳${totalSubtotal.toFixed(2)}.`,
        });
      }

      // Check if coupon has no eligible items
      if (eligibleItems.length === 0) {
        // Check if items were excluded due to brand/category exclusions
        const hasExcludedBrands = nonEligibleItems.some((item) =>
          excludedBrandIds.includes(item.brand_id || "")
        );
        const hasExcludedCategories = nonEligibleItems.some((item) =>
          item.category_id && excludedCategoryIds.includes(item.category_id)
        );

        let message = "This coupon cannot be applied to your cart.";
        if (hasExcludedBrands) {
          message = "This coupon is not valid for the brands in your cart.";
        } else if (hasExcludedCategories) {
          message = "This coupon is not valid for the categories in your cart.";
        } else if (applicableType === "products") {
          message = "This coupon is only valid for specific products. None of the items in your cart are eligible.";
        } else if (applicableType === "categories") {
          message = "This coupon is only valid for specific categories. None of the items in your cart are eligible.";
        }

        return NextResponse.json({
          success: false,
          valid: false,
          message,
        });
      }

      // Calculate discount amount based on eligible subtotal
      let discountAmount = 0;
      if (couponData.discount_type === "percentage") {
        discountAmount = (eligibleSubtotal * couponData.coupon_amount) / 100;
      } else if (couponData.discount_type === "amount") {
        discountAmount = Math.min(couponData.coupon_amount, eligibleSubtotal);
      }

      // Ensure discount doesn't exceed eligible subtotal
      discountAmount = Math.min(discountAmount, eligibleSubtotal);

      // Round to 2 decimal places
      discountAmount = Math.round(discountAmount * 100) / 100;

      return NextResponse.json({
        success: true,
        valid: true,
        message:
          eligibleItems.length === items.length
            ? "Coupon applied successfully to all items"
            : `Coupon applied to ${eligibleItems.length} of ${items.length} items`,
        coupon: {
          _id: couponData._id.toString(),
          coupon_code: couponData.coupon_code,
          description: couponData.description,
          discount_type: couponData.discount_type,
          coupon_amount: couponData.coupon_amount,
          discount_amount: discountAmount,
          expiry_date: couponData.expiry_date,
          remaining_uses: couponData.maximum_use - couponData.used_count,
          applicable_type: applicableType,
          minimum_purchase: minimumPurchase,
        },
        eligible_items: eligibleItems,
        eligible_subtotal: eligibleSubtotal,
        non_eligible_subtotal: nonEligibleSubtotal,
        total_subtotal: eligibleSubtotal + nonEligibleSubtotal,
      });
    }

    // Backward compatibility: if no items provided, use order_total
    const total = order_total || 0;

    // Check minimum purchase requirement
    if (minimumPurchase > 0 && total < minimumPurchase) {
      return NextResponse.json({
        success: false,
        valid: false,
        message: `This coupon requires a minimum purchase of ৳${minimumPurchase}. Your current subtotal is ৳${total.toFixed(2)}.`,
      });
    }

    // Calculate discount amount
    let discount_amount = 0;
    if (couponData.discount_type === "percentage") {
      discount_amount = (total * couponData.coupon_amount) / 100;
    } else if (couponData.discount_type === "amount") {
      discount_amount = Math.min(couponData.coupon_amount, total);
    }

    // Ensure discount doesn't exceed order total
    discount_amount = Math.min(discount_amount, total);

    // Round to 2 decimal places
    discount_amount = Math.round(discount_amount * 100) / 100;

    return NextResponse.json({
      success: true,
      valid: true,
      message: "Coupon applied successfully",
      coupon: {
        _id: couponData._id.toString(),
        coupon_code: couponData.coupon_code,
        description: couponData.description,
        discount_type: couponData.discount_type,
        coupon_amount: couponData.coupon_amount,
        discount_amount: discount_amount,
        expiry_date: couponData.expiry_date,
        remaining_uses: couponData.maximum_use - couponData.used_count,
        applicable_type: applicableType,
        minimum_purchase: minimumPurchase,
      },
    });
  } catch (error: any) {
    console.error("Error validating coupon:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          message: "Failed to validate coupon",
          details: error.message,
        },
      },
      { status: 500 }
    );
  }
}
