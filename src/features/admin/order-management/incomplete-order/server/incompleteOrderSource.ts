import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";

/**
 * The OrderSource that marks an order as having come through the
 * incomplete-order flow. The incomplete order itself is deleted on confirm, so
 * this is the only trace left of where the order originated.
 */
export const INCOMPLETE_ORDER_SOURCE_NAME = "Incomplete Order";

let cachedSourceId: string | null = null;

/** Case-insensitive so a source added by hand is reused, not duplicated. */
async function findSourceId(): Promise<string | null> {
  const existing = await OrderSourceModel.findOne({
    name: { $regex: `^${INCOMPLETE_ORDER_SOURCE_NAME}$`, $options: "i" },
  })
    .select("_id")
    .lean();

  return existing?._id ? String(existing._id) : null;
}

/**
 * Get (creating on first use) the "Incomplete Order" order source id.
 *
 * Returns null instead of throwing — a missing source must never be the reason
 * a confirmation fails; the order is still created, just without the tag.
 */
export async function resolveIncompleteOrderSourceId(): Promise<string | null> {
  if (cachedSourceId) return cachedSourceId;

  try {
    const existingId = await findSourceId();
    if (existingId) {
      cachedSourceId = existingId;
      return cachedSourceId;
    }

    const created = await OrderSourceModel.create({
      name: INCOMPLETE_ORDER_SOURCE_NAME,
      description:
        "Orders confirmed from the Incomplete Orders page (created automatically)",
      is_active: true,
    });

    cachedSourceId = String(created._id);
    return cachedSourceId;
  } catch (error) {
    // Two confirmations racing on first use: one wins the unique name index,
    // the other reads the winner's document.
    try {
      const existingId = await findSourceId();
      if (existingId) {
        cachedSourceId = existingId;
        return cachedSourceId;
      }
    } catch {
      /* fall through to the null return */
    }

    console.error("Failed to resolve the incomplete-order source:", error);
    return null;
  }
}
