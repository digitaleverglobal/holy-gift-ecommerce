/**
 * What a Steadfast delivery status means for our order. Shared by the
 * Steadfast webhook and the bulk courier sync so both move orders the same way.
 *
 * Steadfast's status reference:
 * - pending, in_review (every parcel starts here), hold, unknown: in flight
 * - *_approval_pending: the rider's word, not confirmed. "Do not settle your
 *   books on it — wait for delivered, partial_delivered or cancelled."
 * - delivered, partial_delivered, cancelled: confirmed outcomes
 * - exceptional: lost/damaged/off the normal path; needs a person
 * returned / partial_returned / damaged / rejected are older values, still
 * accepted in case a webhook sends them.
 */
export type SteadfastOutcome =
  | "in_flight"
  | "delivered"
  | "partial"
  | "cancelled"
  | "returned"
  | "damaged"
  | "exceptional";

export function classifySteadfastStatus(raw: string | null | undefined): SteadfastOutcome {
  const status = (raw || "").trim().toLowerCase();
  // Unconfirmed rider reports first: "delivered_approval_pending" must never
  // read as "delivered"
  if (status.endsWith("_approval_pending")) return "in_flight";
  switch (status) {
    case "delivered":
      return "delivered";
    case "partial_delivered":
    case "partial_returned":
      return "partial";
    case "cancelled":
      return "cancelled";
    case "returned":
    case "rejected":
      return "returned";
    case "damaged":
      return "damaged";
    case "exceptional":
      return "exceptional";
    default:
      return "in_flight";
  }
}

/**
 * Statuses the courier sync re-reads. Anything still in flight can change, so
 * it is checked again. Confirmed outcomes are not, since they do not change.
 */
export const STEADFAST_OPEN_STATUSES = [
  "in_review",
  "pending",
  "hold",
  "unknown",
  "delivered_approval_pending",
  "partial_delivered_approval_pending",
  "cancelled_approval_pending",
  "unknown_approval_pending",
] as const;

/** Confirmed outcomes; the only ones that finalize COD. */
export function isSteadfastFinal(raw: string | null | undefined): boolean {
  const outcome = classifySteadfastStatus(raw);
  return outcome !== "in_flight" && outcome !== "exceptional";
}

/**
 * Courier status we store while Steadfast has an open cancellation request
 * (the recipient asked to cancel; staff must choose Ask to resend or Cancel
 * parcel on Steadfast). Our own value, not a Steadfast status: the order stays
 * in_courier, and the next Steadfast delivery status replaces it.
 */
export const STEADFAST_RETURN_REQUEST = "return_request";

/**
 * Short, readable label for a raw Steadfast status, for the order panel.
 * Unknown values are returned as-is so nothing is hidden.
 */
export function steadfastStatusLabel(raw: string | null | undefined): string {
  const status = (raw || "").trim().toLowerCase();
  if (!status) return "No courier status";
  const labels: Record<string, string> = {
    in_review: "In review (courier yet to approve)",
    pending: "Approved, with courier",
    hold: "On hold",
    delivered: "Delivered",
    partial_delivered: "Partially delivered",
    cancelled: "Failed, returning",
    returned: "Returned",
    partial_returned: "Partially returned",
    rejected: "Rejected",
    damaged: "Damaged",
    exceptional: "Needs attention",
    unknown: "Unknown",
    delivered_approval_pending: "Delivered (awaiting confirmation)",
    partial_delivered_approval_pending: "Partial delivery (awaiting confirmation)",
    cancelled_approval_pending: "Failed (awaiting confirmation)",
    unknown_approval_pending: "Unknown (awaiting confirmation)",
    // Order-level events Steadfast sends alongside the delivery status. Labels
    // only: they do not move an order until their meaning is confirmed.
    "order.delivered": "Delivered (order event)",
    "order.returned": "Returned (order event)",
    "order.returned-to-merchant": "Returned to merchant",
    "order.return-in-transit": "Return in transit",
    "order.return-id-created": "Return requested",
    "order.paid-return": "Return paid",
    [STEADFAST_RETURN_REQUEST]: "Return Request",
    "order.pickup-cancelled": "Pickup cancelled",
  };
  return labels[status] ?? raw ?? status;
}

/**
 * Label for the courier status shown in the panel. A pending return request
 * takes precedence over the raw Steadfast status it sits on (pending).
 */
export function courierDisplayLabel(order: {
  courier_status?: string | null;
  steadfast_status?: string | null;
}): string {
  if (order.courier_status === STEADFAST_RETURN_REQUEST) return "Return Request";
  return steadfastStatusLabel(order.steadfast_status);
}

export interface SteadfastTransition {
  /** New order_status, or undefined to leave the order where it is. */
  orderStatus?: string;
  /** Delivered from in_courier: mark completed and clear the due amount. */
  complete?: boolean;
  /** Timestamp field to set to the event time. */
  timestampField?: string;
  /** Why the order was not moved, for sync results and logs. */
  reason?: string;
}

// Which order statuses each outcome may move an order out of. Anything else
// (already completed, cancelled by staff, returned, ...) is left alone, so a
// late or repeated event cannot rewind or overwrite an order.
const ACTIVE = ["in_courier", "pending_return"];

export function planSteadfastTransition(
  raw: string | null | undefined,
  currentOrderStatus: string | null | undefined,
): SteadfastTransition {
  const outcome = classifySteadfastStatus(raw);
  const current = currentOrderStatus || "";

  const move = (allowed: string[], plan: SteadfastTransition): SteadfastTransition =>
    allowed.includes(current)
      ? plan
      : { reason: `Order is "${current || "none"}"; Steadfast "${raw}" does not move it` };

  switch (outcome) {
    case "in_flight":
      return { reason: `Steadfast "${raw}" is not a confirmed outcome` };
    case "exceptional":
      return { reason: `Steadfast "${raw}" needs attention; contact Steadfast support` };
    case "delivered":
      return move(ACTIVE, {
        orderStatus: "completed",
        complete: true,
        timestampField: "delivered_at",
      });
    case "partial":
      return move(ACTIVE, {
        orderStatus: "partially_returned",
        timestampField: "partially_returned_at",
      });
    case "cancelled":
      // Steadfast "cancelled" means the delivery failed and the parcel is on
      // its way back, so the order waits as pending_return until it arrives.
      // "cancelled" is kept for orders cancelled by staff in this panel.
      return move(["in_courier"], {
        orderStatus: "pending_return",
        timestampField: "pending_return_initiated_at",
      });
    case "returned":
      return move([...ACTIVE, "partially_returned"], {
        orderStatus: "returned",
        timestampField: "returned_at",
      });
    case "damaged":
      return move(ACTIVE, {
        orderStatus: "damaged",
        timestampField: "damaged_at",
      });
  }
}
