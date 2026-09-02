import { isKnownOrderStatus } from "./orderStatusRegistry";

/**
 * Mongoose validator for `Order.order_status`.
 *
 * Replaces the old static enum: accepts built-in slugs, legacy slugs and
 * custom status slugs (active + inactive — inactive customs must stay valid
 * on historical orders, plan §14), rejects typos/unknown values.
 *
 * The registry caches its snapshot (60s TTL) and never throws on DB failure
 * (falls back to built-ins), so order saves can never be blocked by a
 * status-config outage.
 */
export async function validateOrderStatus(value: string): Promise<boolean> {
  if (typeof value !== "string") return false;
  return isKnownOrderStatus(value);
}
