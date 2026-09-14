import type { PipelineStage } from "mongoose";
import { orderItemLookup } from "./orderItemLookup";

type ItemReference = { _id: unknown; product_variant_id?: unknown };
type OrderWithItems = { items?: ItemReference[] };
type HydratedItem = ItemReference & Record<string, unknown>;
type AggregateItems = (pipeline: PipelineStage[]) => Promise<HydratedItem[]>;

// Bounds both $in size and the documents retained by $group. No data survives
// the request. Small pages continue to use the original single aggregation.
export const ORDER_ITEM_BATCH_SIZE = 500;

export const lightweightOrderItemLookup: PipelineStage.Lookup = {
  $lookup: {
    from: "orderitems",
    localField: "_id",
    foreignField: "order_id",
    as: "items",
    pipeline: [{ $limit: 5 }, { $project: { _id: 1, product_variant_id: 1 } }],
  },
};

export function buildBatchOrderItemsPipeline(ids: unknown[]): PipelineStage[] {
  const stages = orderItemLookup.$lookup.pipeline;
  return [
    { $match: { _id: { $in: ids } } },
    {
      $group: {
        _id: "$product_variant_id",
        originalItems: { $push: "$$ROOT" },
        product_variant_id: { $first: "$product_variant_id" },
      },
    },
    // The existing variant/product and attribute joins now run once per group.
    ...stages.slice(0, 3),
    { $unwind: "$originalItems" },
    {
      $set: {
        "originalItems.product_variant_id": {
          $ifNull: ["$product_variant_id", "$$REMOVE"],
        },
        "originalItems.attributes": "$attributes",
      },
    },
    { $replaceRoot: { newRoot: "$originalItems" } },
    // Preserve the original snapshot fallback and projection. The five-item
    // cap was already applied separately to each order, never to this batch.
    ...stages.slice(3, -1),
  ] as PipelineStage[];
}

function objectIdKey(value: unknown): string | null {
  if (!value || typeof value !== "object" || !("toHexString" in value)) {
    return null;
  }
  const toHexString = value.toHexString;
  return typeof toHexString === "function" ? toHexString.call(value) : null;
}

/**
 * Returns false without modifying orders when legacy lookup semantics need to
 * be used (e.g. an array-valued reference can expand one item into several).
 * Query errors propagate to the caller, which also retries the legacy path.
 */
export async function hydrateOrderItems(
  orders: OrderWithItems[],
  aggregate: AggregateItems,
): Promise<boolean> {
  const references = new Map<string, ItemReference>();
  for (const order of orders) {
    for (const item of order.items ?? []) {
      const key = objectIdKey(item._id);
      if (
        !key ||
        (item.product_variant_id != null &&
          !objectIdKey(item.product_variant_id))
      ) {
        return false;
      }
      references.set(key, item);
    }
  }

  const ids = Array.from(references.values(), (item) => item._id);
  const hydrated = new Map<string, HydratedItem>();
  for (let offset = 0; offset < ids.length; offset += ORDER_ITEM_BATCH_SIZE) {
    const batch = ids.slice(offset, offset + ORDER_ITEM_BATCH_SIZE);
    const items = await aggregate(buildBatchOrderItemsPipeline(batch));
    for (const item of items) {
      const key = objectIdKey(item._id);
      if (!key || !references.has(key) || hydrated.has(key)) return false;
      // Missing/deleted items are checked before committing below.
      hydrated.set(key, item);
    }
  }
  if (hydrated.size !== references.size) return false;

  // $group changes result order. Reconstruct from the original per-order item
  // references to preserve ordering, membership, and the existing five-item cap.
  for (const order of orders) {
    if (order.items) {
      order.items = order.items.map(
        (item) => hydrated.get(objectIdKey(item._id)!)!,
      );
    }
  }
  return true;
}
