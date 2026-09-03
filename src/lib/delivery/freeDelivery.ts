import mongoose from "mongoose";
import { DeliveryChargeModel } from "@/features/admin/deliveryPartners/schema/deliveryChargeSchema";
import { DeliverySettingsModel } from "@/features/admin/deliveryPartners/schema/deliverySettingsSchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";

export type DeliveryLocation = "inside_dhaka" | "outside_dhaka";

export interface DeliveryQuoteItem {
  product_id?: string;
  product_variant_id?: string;
  quantity: number;
}

export interface FreeDeliveryQuote {
  merchandise_subtotal: number;
  base_delivery_charge: number;
  shipping_charge: number;
  is_free_delivery: boolean;
  free_delivery_reason: "product" | "cart_total" | null;
  threshold_enabled: boolean;
  threshold_amount: number;
  amount_remaining: number;
}

export async function calculateFreeDeliveryQuote(
  items: DeliveryQuoteItem[],
  location: DeliveryLocation,
  discountedSubtotal?: number,
): Promise<FreeDeliveryQuote> {
  const variantIds = items
    .map((item) => item.product_variant_id)
    .filter((id): id is string =>
      Boolean(id && mongoose.Types.ObjectId.isValid(id)),
    );
  const explicitProductIds = items
    .map((item) => item.product_id)
    .filter((id): id is string =>
      Boolean(id && mongoose.Types.ObjectId.isValid(id)),
    );

  const [variants, settings, delivery] = await Promise.all([
    ProductVariantModel.find({ _id: { $in: variantIds } }).lean(),
    DeliverySettingsModel.findOne({ key: "global" }).lean(),
    DeliveryChargeModel.findOne({ location, status: "active" }).lean(),
  ]);
  const variantMap = new Map(
    variants.map((variant) => [String(variant._id), variant]),
  );
  const productIds = new Set(explicitProductIds);
  variants.forEach((variant) => productIds.add(String(variant.product_id)));
  const products = await ProductModel.find({ _id: { $in: [...productIds] } })
    .select("regular_price special_price free_delivery_eligible status")
    .lean();
  const productMap = new Map(
    products.map((product) => [String(product._id), product]),
  );

  if (!delivery) {
    throw new Error("Selected delivery option is unavailable");
  }

  let merchandiseSubtotal = 0;
  let hasEligibleProduct = false;
  for (const item of items) {
    const quantity = Math.max(0, Math.floor(Number(item.quantity) || 0));
    const variant = item.product_variant_id
      ? variantMap.get(item.product_variant_id)
      : undefined;
    if (item.product_variant_id && !variant) {
      throw new Error("A selected product variant is unavailable");
    }
    const productId =
      item.product_id || (variant ? String(variant.product_id) : "");
    const product = productMap.get(productId);
    if (!product || product.status !== "active") {
      throw new Error("A selected product is unavailable");
    }
    if (quantity === 0) throw new Error("Product quantity must be positive");
    const price = variant
      ? Number(variant.special_price || variant.regular_price)
      : Number(product.special_price || product.regular_price);
    merchandiseSubtotal += price * quantity;
    hasEligibleProduct ||= product.free_delivery_eligible === true;
  }

  const deliverySettings = settings as unknown as {
    cart_total_free_delivery_enabled?: boolean;
    cart_total_free_delivery_minimum?: number;
  } | null;
  const thresholdEnabled =
    deliverySettings?.cart_total_free_delivery_enabled === true;
  const thresholdAmount = Number(
    deliverySettings?.cart_total_free_delivery_minimum || 0,
  );
  const thresholdSubtotal = Number.isFinite(discountedSubtotal)
    ? Math.min(merchandiseSubtotal, Math.max(0, Number(discountedSubtotal)))
    : merchandiseSubtotal;
  const meetsThreshold =
    thresholdEnabled &&
    thresholdAmount > 0 &&
    thresholdSubtotal >= thresholdAmount;
  const reason = hasEligibleProduct
    ? "product"
    : meetsThreshold
      ? "cart_total"
      : null;
  const baseDeliveryCharge = Number(delivery?.amount || 0);

  return {
    merchandise_subtotal: merchandiseSubtotal,
    base_delivery_charge: baseDeliveryCharge,
    shipping_charge: reason ? 0 : baseDeliveryCharge,
    is_free_delivery: Boolean(reason),
    free_delivery_reason: reason,
    threshold_enabled: thresholdEnabled,
    threshold_amount: thresholdAmount,
    amount_remaining: thresholdEnabled
      ? Math.max(0, thresholdAmount - thresholdSubtotal)
      : 0,
  };
}
