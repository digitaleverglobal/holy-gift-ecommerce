import { Types } from "mongoose";
import { ProductVariantModel } from "@/database/models";
import {
  OrderItemModel,
  OrderModel,
} from "@/features/admin/orders/schema/orderSchema";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";

// Incomplete-order statuses that still represent an abandoned checkout lead.
// "confirm" records were already converted into a real order by an admin and
// "delete" records are soft-deleted, so both are left untouched.
const OPEN_INCOMPLETE_STATUSES = ["new", "pending", "hold", "not_respond"];

// How long after a real order a late incomplete-order capture (the checkout
// form fires a debounced request on every field change) is still treated as
// part of that same checkout and ignored.
const RECENT_ORDER_WINDOW_MS = 30 * 60 * 1000;

/**
 * Every variant id that belongs to the same products as the given variants.
 * A shopper may switch variants (size/colour) while filling the form, which
 * leaves one incomplete record per variant - all of them are the same lead.
 */
async function getSiblingVariantIds(
  variantIds: (string | Types.ObjectId)[],
): Promise<Types.ObjectId[]> {
  const validIds = variantIds
    .map(String)
    .filter((id) => Types.ObjectId.isValid(id))
    .map((id) => new Types.ObjectId(id));
  if (validIds.length === 0) return [];

  const productIds = await ProductVariantModel.distinct("product_id", {
    _id: { $in: validIds },
  });
  if (productIds.length === 0) return validIds;

  const siblingIds = (await ProductVariantModel.distinct("_id", {
    product_id: { $in: productIds },
  })) as Types.ObjectId[];

  return [...validIds, ...siblingIds];
}

/**
 * Remove the open incomplete-order leads a customer left behind once they
 * actually place the order, so completed checkouts never show up as
 * incomplete orders.
 */
export async function clearIncompleteOrdersForPlacedOrder(params: {
  phone: string;
  customerId?: Types.ObjectId | string;
  variantIds: (string | Types.ObjectId)[];
}) {
  const variantIds = await getSiblingVariantIds(params.variantIds);
  if (variantIds.length === 0) return;

  const owner: Record<string, unknown>[] = [{ phone: params.phone }];
  if (params.customerId) owner.push({ customer: params.customerId });

  await IncompleteOrderModel.deleteMany({
    $or: owner,
    product_variant_id: { $in: variantIds },
    status: { $in: OPEN_INCOMPLETE_STATUSES },
  });
}

/**
 * True when the customer placed a real order for this product very recently,
 * meaning an incoming incomplete-order capture is a late echo of a checkout
 * that already completed and must not be saved.
 */
export async function hasRecentPlacedOrderForVariant(params: {
  customerId: Types.ObjectId | string;
  variantId: string | Types.ObjectId;
}): Promise<boolean> {
  const variantIds = await getSiblingVariantIds([params.variantId]);
  if (variantIds.length === 0) return false;

  const recentOrderIds = await OrderModel.distinct("_id", {
    customer: params.customerId,
    createdAt: { $gte: new Date(Date.now() - RECENT_ORDER_WINDOW_MS) },
  });
  if (recentOrderIds.length === 0) return false;

  const match = await OrderItemModel.exists({
    order_id: { $in: recentOrderIds },
    product_variant_id: { $in: variantIds },
  });
  return Boolean(match);
}
