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
  /** Resolved (highest-wins) charge per location, before free-delivery waivers. */
  delivery_charges: Record<DeliveryLocation, number>;
}

/**
 * Resolves the effective delivery charge for a set of variant ids using
 * the highest-wins rule (global charge vs per-product overrides). Used by
 * flows that need only the charge — e.g. admin order confirmation.
 */
export async function resolveDeliveryChargeForVariants(
  variantIds: string[],
  location: DeliveryLocation,
): Promise<number> {
  const [variants, globalCharge] = await Promise.all([
    ProductVariantModel.find({ _id: { $in: variantIds } })
      .select("product_id")
      .lean(),
    DeliveryChargeModel.findOne({ location, status: "active" }).lean(),
  ]);
  if (!globalCharge) return 0;
  const productIds = [
    ...new Set(variants.map((variant) => String(variant.product_id))),
  ];
  const products = await ProductModel.find({ _id: { $in: productIds } })
    .select("delivery_charge_inside_dhaka delivery_charge_outside_dhaka")
    .lean();
  const chargeField =
    location === "inside_dhaka"
      ? "delivery_charge_inside_dhaka"
      : "delivery_charge_outside_dhaka";
  let amount = Number(globalCharge.amount || 0);
  for (const product of products) {
    const override = product[chargeField];
    if (override !== null && override !== undefined) {
      amount = Math.max(amount, Number(override) || 0);
    }
  }
  return amount;
}

export async function calculateFreeDeliveryQuote(
  items: DeliveryQuoteItem[],
  location: DeliveryLocation,
  discountedSubtotal?: number,
  /** Campaign/product gifts: matching variants are priced at their gift `price`. */
  giftOverride?: Array<{ variant_ids: string[]; price: number }>,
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

  const [variants, settings, activeDeliveryCharges] = await Promise.all([
    ProductVariantModel.find({ _id: { $in: variantIds } }).lean(),
    DeliverySettingsModel.findOne({ key: "global" }).lean(),
    DeliveryChargeModel.find({ status: "active" }).lean(),
  ]);
  const variantMap = new Map(
    variants.map((variant) => [String(variant._id), variant]),
  );
  const productIds = new Set(explicitProductIds);
  variants.forEach((variant) => productIds.add(String(variant.product_id)));
  const products = await ProductModel.find({ _id: { $in: [...productIds] } })
    .select(
      "regular_price special_price free_delivery_eligible status " +
        "delivery_charge_inside_dhaka delivery_charge_outside_dhaka",
    )
    .lean();
  const productMap = new Map(
    products.map((product) => [String(product._id), product]),
  );

  const globalChargeFor = (loc: DeliveryLocation) =>
    activeDeliveryCharges.find((charge) => charge.location === loc);

  const delivery = globalChargeFor(location);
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
    // 🎁 Gift lines (campaign or product) may reference an inactive product
    // — the admin chose it deliberately — so only regular items are
    // status-checked.
    const giftEntry = giftOverride?.find((g) =>
      g.variant_ids.includes(String(item.product_variant_id)),
    );
    const isGiftLine = Boolean(giftEntry);
    if (!product || (!isGiftLine && product.status !== "active")) {
      throw new Error("A selected product is unavailable");
    }
    if (quantity === 0) throw new Error("Product quantity must be positive");
    const price = isGiftLine
      ? Number(giftEntry!.price || 0)
      : variant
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
  // Per-product delivery charges compete with the global amount — the
  // highest value wins for each location.
  const resolveChargeFor = (loc: DeliveryLocation): number => {
    let amount = Number(globalChargeFor(loc)?.amount || 0);
    const chargeField =
      loc === "inside_dhaka"
        ? "delivery_charge_inside_dhaka"
        : "delivery_charge_outside_dhaka";
    for (const item of items) {
      const productId =
        item.product_id || (item.product_variant_id
          ? String(variantMap.get(item.product_variant_id)?.product_id || "")
          : "");
      const product = productMap.get(productId);
      const override = product?.[chargeField];
      if (override !== null && override !== undefined) {
        amount = Math.max(amount, Number(override) || 0);
      }
    }
    return amount;
  };

  const deliveryCharges = {
    inside_dhaka: resolveChargeFor("inside_dhaka"),
    outside_dhaka: resolveChargeFor("outside_dhaka"),
  };
  const resolvedBaseCharge = deliveryCharges[location];

  return {
    merchandise_subtotal: merchandiseSubtotal,
    base_delivery_charge: resolvedBaseCharge,
    shipping_charge: reason ? 0 : resolvedBaseCharge,
    is_free_delivery: Boolean(reason),
    free_delivery_reason: reason,
    threshold_enabled: thresholdEnabled,
    threshold_amount: thresholdAmount,
    amount_remaining: thresholdEnabled
      ? Math.max(0, thresholdAmount - thresholdSubtotal)
      : 0,
    delivery_charges: deliveryCharges,
  };
}
