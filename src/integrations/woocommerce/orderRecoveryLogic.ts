// Pure helpers for WooCommerce order recovery: the webhook health check and
// the missed-order backfill. Kept free of "server-only"/DB imports so they can
// be unit tested with node:test.
import { sameWebhookPath } from "@/integrations/core/webhookIdentity";

/** Longest window one backfill run may cover. */
export const WOO_ORDER_BACKFILL_MAX_DAYS = 92;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Validate a backfill window. `to` is clamped to now; the window must be
 * non-empty and at most WOO_ORDER_BACKFILL_MAX_DAYS long.
 */
export function resolveBackfillWindow(
  fromValue: string,
  toValue: string | undefined,
  now: Date = new Date(),
): { from: Date; to: Date } {
  const from = new Date(fromValue);
  const requestedTo = toValue ? new Date(toValue) : now;
  if (Number.isNaN(from.getTime())) throw new Error("Invalid start date");
  if (Number.isNaN(requestedTo.getTime())) throw new Error("Invalid end date");
  const to = requestedTo > now ? now : requestedTo;
  if (from >= to) throw new Error("Start date must be before the end date");
  if (to.getTime() - from.getTime() > WOO_ORDER_BACKFILL_MAX_DAYS * DAY_MS) {
    throw new Error(
      `A backfill can cover at most ${WOO_ORDER_BACKFILL_MAX_DAYS} days`,
    );
  }
  return { from, to };
}

/** WooCommerce `after`/`before` value, read as GMT with `dates_are_gmt=true`. */
export function toWooGmtParam(date: Date) {
  return date.toISOString().slice(0, 19);
}

/** Orders that never became real orders (block checkout drafts, trash). */
export function isBackfillableWooOrderStatus(status: string | undefined) {
  return status !== "checkout-draft" && status !== "trash";
}

export type WooWebhookHealthState =
  | "active"
  | "paused"
  | "disabled"
  | "missing"
  | "url_mismatch";

export interface WooWebhookHealthItem {
  topic: string;
  state: WooWebhookHealthState;
  external_webhook_id?: string;
}

export interface WooWebhookHealthResult {
  healthy: boolean;
  items: WooWebhookHealthItem[];
  problems: WooWebhookHealthItem[];
}

/** Order webhooks are the ones whose loss silently stops new orders. */
export function orderTopicProblems<T extends { topic: string }>(
  problems: readonly T[] | undefined,
) {
  return (problems || []).filter((problem) =>
    problem.topic.startsWith("order."),
  );
}

/**
 * Whether a health check changed the order-sync state, so admins are notified
 * once when order webhooks go down and once when they come back — not on
 * every check while the state is unchanged.
 */
export function orderWebhookTransition(
  previousProblems: ReadonlyArray<{ topic: string }> | undefined,
  nextProblems: ReadonlyArray<{ topic: string }>,
): "down" | "recovered" | null {
  const wasDown = orderTopicProblems(previousProblems).length > 0;
  const isDown = orderTopicProblems(nextProblems).length > 0;
  if (isDown && !wasDown) return "down";
  if (!isDown && wasDown) return "recovered";
  return null;
}

/**
 * Compare the webhooks we registered with what WooCommerce reports. Woo
 * disables a webhook after repeated failed deliveries without telling us, so
 * the remote status is the only source of truth.
 */
export function evaluateWooWebhookHealth(input: {
  topics: readonly string[];
  local: Array<{ topic: string; external_webhook_id?: string }>;
  remote: Array<{
    id: number | string;
    topic: string;
    status: string;
    delivery_url?: string;
  }>;
  expectedDeliveryUrl: string;
}): WooWebhookHealthResult {
  const items = input.topics.map((topic): WooWebhookHealthItem => {
    const local = input.local.find((item) => item.topic === topic);
    const remote = local?.external_webhook_id
      ? input.remote.find(
          (item) =>
            String(item.id) === local.external_webhook_id &&
            item.topic === topic,
        )
      : undefined;
    const external_webhook_id = local?.external_webhook_id;
    if (!remote) return { topic, state: "missing", external_webhook_id };
    if (remote.status !== "active") {
      return {
        topic,
        state: remote.status === "paused" ? "paused" : "disabled",
        external_webhook_id,
      };
    }
    if (!sameWebhookPath(remote.delivery_url, input.expectedDeliveryUrl)) {
      return { topic, state: "url_mismatch", external_webhook_id };
    }
    return { topic, state: "active", external_webhook_id };
  });
  const problems = items.filter((item) => item.state !== "active");
  return { healthy: problems.length === 0, items, problems };
}
