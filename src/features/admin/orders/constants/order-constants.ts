// Bangladesh Districts
export const BANGLADESH_DISTRICTS = [
  "Bagerhat",
  "Bandarban",
  "Barguna",
  "Barisal",
  "Bhola",
  "Bogra",
  "Brahmanbaria",
  "Chandpur",
  "Chattogram",
  "Chuadanga",
  "Comilla",
  "Cox's Bazar",
  "Dhaka",
  "Dinajpur",
  "Faridpur",
  "Feni",
  "Gaibandha",
  "Gazipur",
  "Gopalganj",
  "Habiganj",
  "Jamalpur",
  "Jessore",
  "Jhalokati",
  "Jhenaidah",
  "Joypurhat",
  "Khagrachhari",
  "Khulna",
  "Kishoreganj",
  "Kurigram",
  "Kushtia",
  "Lakshmipur",
  "Lalmonirhat",
  "Madaripur",
  "Magura",
  "Manikganj",
  "Meherpur",
  "Moulvibazar",
  "Munshiganj",
  "Mymensingh",
  "Naogaon",
  "Narail",
  "Narayanganj",
  "Narsingdi",
  "Natore",
  "Nawabganj",
  "Netrakona",
  "Nilphamari",
  "Noakhali",
  "Pabna",
  "Panchagarh",
  "Patuakhali",
  "Pirojpur",
  "Rajbari",
  "Rajshahi",
  "Rangamati",
  "Rangpur",
  "Satkhira",
  "Shariatpur",
  "Sherpur",
  "Sirajganj",
  "Sunamganj",
  "Sylhet",
  "Tangail",
  "Thakurgaon",
];

// Order Status Options - matching your schema
export const ORDER_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "not_responding", label: "Not Responding" },
  { value: "processing", label: "Processing" },
  { value: "confirmed", label: "Confirmed" },
  { value: "failed", label: "Failed" },
  { value: "in_courier", label: "In Courier" },
  { value: "cod_changed", label: "COD Changed" },
  { value: "delivered", label: "Delivered" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "returned", label: "Returned" },
  { value: "hold", label: "Hold" },
  { value: "pending_return", label: "Pending Return" },
  { value: "damaged", label: "Damaged" },
  { value: "hand_delivery", label: "Hand Delivery" },
  { value: "hand_delivery_completed", label: "Hand Delivery Completed" },
  { value: "other", label: "Other" },
] as const;

// ═══════════════════════════════════════════════════════════════
// BUILT-IN ORDER STATUSES — single source of truth
// ═══════════════════════════════════════════════════════════════
// Custom statuses created from Settings live in the DB (OrderStatusModel).
// Built-in statuses stay code-owned so core flows (stock, courier, COD)
// can never break. The OrderStatusRegistry merges both.
// See CUSTOM_ORDER_STATUS_PLAN.md §8.

/**
 * Behavior categories a CUSTOM status can be mapped to (acts_as).
 * Business logic (stock/SMS/auto-pay) keys off this instead of raw slugs.
 * NOTE: "in_courier" is listed for completeness but is BLOCKED for custom
 * statuses (see BLOCKED_ACTS_AS_FOR_CUSTOM) — it must only be set by the
 * Steadfast submission flow to avoid stock double-reduction.
 */
export const ACTS_AS_CATEGORIES = [
  "pending",
  "processing",
  "in_courier",
  "delivered",
  "completed",
  "cancelled",
  "returned",
  "hold",
  "other",
] as const;

export type ActsAsCategory = (typeof ACTS_AS_CATEGORIES)[number];

/**
 * Behavior categories covering built-in statuses that have their own
 * dedicated side effects (e.g. confirmed → confirmed SMS, hand_delivery_completed
 * → stock reduce + auto-pay). Custom statuses never receive these; the registry
 * resolves built-ins to them so behavior stays byte-identical.
 */
export type BehaviorCategory =
  | ActsAsCategory
  | "confirmed"
  | "hand_delivery"
  | "hand_delivery_completed"
  | "pending_return"
  | "partially_returned"
  | "damaged";

export interface BuiltinOrderStatus {
  value: string;
  label: string;
  /** Business-logic category the registry resolves for this status */
  actsAs: BehaviorCategory;
  /** Display position (tabs, dropdowns). Matches the historical tab order. */
  sortOrder: number;
  color: string;
  bgColor: string;
  textColor: string;
  icon: string;
}

/**
 * The 17 built-in statuses from the Order schema + legacy "cod_changed"
 * (kept because historical orders/transitions still reference it).
 * Colors are transcribed from orderStatusFormatter STATUS_CONFIG so rendering
 * stays identical (not_responding/in_complete had no config there and rendered
 * with the neutral "other" styling — preserved).
 */
export const BUILTIN_ORDER_STATUSES: readonly BuiltinOrderStatus[] = [
  {
    value: "pending",
    label: "Pending",
    actsAs: "pending",
    sortOrder: 1,
    color: "#F59E0B",
    bgColor: "#FEF3C7",
    textColor: "#92400E",
    icon: "⏳",
  },
  {
    value: "not_responding",
    label: "Not Responding",
    actsAs: "pending",
    sortOrder: 2,
    color: "#6B7280",
    bgColor: "#F3F4F6",
    textColor: "#374151",
    icon: "❓",
  },
  {
    value: "confirmed",
    label: "Confirmed",
    actsAs: "confirmed",
    sortOrder: 3,
    color: "#10B981",
    bgColor: "#D1FAE5",
    textColor: "#065F46",
    icon: "✅",
  },
  {
    value: "processing",
    label: "Processing",
    actsAs: "processing",
    sortOrder: 4,
    color: "#3B82F6",
    bgColor: "#DBEAFE",
    textColor: "#1E40AF",
    icon: "⚙️",
  },
  {
    value: "in_courier",
    label: "In Courier",
    actsAs: "in_courier",
    sortOrder: 5,
    color: "#6366F1",
    bgColor: "#E0E7FF",
    textColor: "#3730A3",
    icon: "🚛",
  },
  {
    value: "delivered",
    label: "Delivered",
    actsAs: "delivered",
    sortOrder: 6,
    color: "#059669",
    bgColor: "#ECFDF5",
    textColor: "#047857",
    icon: "📦",
  },
  {
    value: "completed",
    label: "Completed",
    actsAs: "completed",
    sortOrder: 7,
    color: "#22C55E",
    bgColor: "#F0FDF4",
    textColor: "#15803D",
    icon: "🎉",
  },
  {
    value: "cancelled",
    label: "Cancelled",
    actsAs: "cancelled",
    sortOrder: 8,
    color: "#6B7280",
    bgColor: "#F9FAFB",
    textColor: "#374151",
    icon: "❌",
  },
  {
    value: "returned",
    label: "Returned",
    actsAs: "returned",
    sortOrder: 9,
    color: "#EF4444",
    bgColor: "#FEF2F2",
    textColor: "#DC2626",
    icon: "↩️",
  },
  {
    value: "partially_returned",
    label: "Partially Returned",
    actsAs: "partially_returned",
    sortOrder: 10,
    color: "#F59E0B",
    bgColor: "#FFFBEB",
    textColor: "#D97706",
    icon: "↩️",
  },
  {
    value: "pending_return",
    label: "Pending Return",
    actsAs: "pending_return",
    sortOrder: 11,
    color: "#EF4444",
    bgColor: "#FEF2F2",
    textColor: "#DC2626",
    icon: "🔄",
  },
  {
    value: "hold",
    label: "Hold",
    actsAs: "hold",
    sortOrder: 12,
    color: "#F59E0B",
    bgColor: "#FFFBEB",
    textColor: "#D97706",
    icon: "⏸️",
  },
  {
    value: "damaged",
    label: "Damaged",
    actsAs: "damaged",
    sortOrder: 13,
    color: "#EF4444",
    bgColor: "#FEF2F2",
    textColor: "#DC2626",
    icon: "💥",
  },
  {
    value: "hand_delivery",
    label: "Hand Delivery",
    actsAs: "hand_delivery",
    sortOrder: 14,
    color: "#8B5CF6",
    bgColor: "#EDE9FE",
    textColor: "#5B21B6",
    icon: "👤",
  },
  {
    value: "hand_delivery_completed",
    label: "Hand Delivery Completed",
    actsAs: "hand_delivery_completed",
    sortOrder: 15,
    color: "#059669",
    bgColor: "#ECFDF5",
    textColor: "#047857",
    icon: "✅",
  },
  {
    value: "other",
    label: "Other",
    actsAs: "other",
    sortOrder: 16,
    color: "#6B7280",
    bgColor: "#F3F4F6",
    textColor: "#374151",
    icon: "❓",
  },
  {
    value: "in_complete",
    label: "Incomplete",
    actsAs: "pending",
    sortOrder: 17,
    color: "#6B7280",
    bgColor: "#F3F4F6",
    textColor: "#374151",
    icon: "❓",
  },
];

/** Legacy status slugs not in the schema enum anymore but present on historical orders */
export const LEGACY_ORDER_STATUSES = ["cod_changed"] as const;

/**
 * The single built-in transition matrix (code-owned, read-only).
 *
 * Consolidation notes (the previous 4 drifting copies):
 * - Base = the order-management constant.ts copy (what bulk/IVR/bulk-modal enforce)
 * - + hand_delivery / hand_delivery_completed keys (bulk previously couldn't move
 *   hand_delivery orders at all; matches single-update API & sidebar)
 * - + not_responding targets (matches single-update API)
 * - + hold key (matches single-update API & sidebar; minus in_courier per the
 *   rule above — it was missing entirely and crashed DEFAULT_TRANSITIONS_TO)
 * - in_courier stays OUT of targets on purpose: manual in_courier is documented
 *   as not allowed — it must only be set by the Steadfast submission flow
 *   (stock double-reduction protection). in_courier exits gain "hold"
 *   (matches API + sidebar).
 */
export const BUILTIN_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: [
    "pending",
    "not_responding",
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  not_responding: [
    "not_responding",
    "pending",
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  confirmed: [
    "confirmed",
    "processing",
    "hold",
    "cancelled",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  processing: [
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  hold: [
    "hold",
    "pending",
    "not_responding",
    "processing",
    "confirmed",
    "cancelled",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
    "other",
  ],
  in_courier: [
    "in_courier",
    "hold",
    "delivered",
    "completed",
    "pending_return",
    "returned",
    "damaged",
  ],
  cod_changed: [
    "delivered",
    "completed",
    "pending_return",
    "returned",
    "damaged",
  ],
  delivered: ["delivered", "completed"],
  completed: [], // Terminal — no updates allowed
  cancelled: ["cancelled", "pending", "not_responding", "processing"],
  pending_return: [
    "pending_return",
    "delivered",
    "completed",
    "returned",
    "damaged",
  ],
  returned: ["returned", "completed", "damaged"],
  damaged: ["damaged", "returned", "cancelled"],
  hand_delivery: [
    "hand_delivery",
    "hand_delivery_completed",
    "delivered",
    "completed",
    "cancelled",
    "returned",
    "damaged",
  ],
  hand_delivery_completed: [], // Terminal — no updates allowed
  other: [
    "other",
    "pending",
    "not_responding",
    "processing",
    "confirmed",
    "hold",
    "cancelled",
    "delivered",
    "completed",
    "returned",
    "pending_return",
    "damaged",
    "hand_delivery",
    "hand_delivery_completed",
  ],
};

/**
 * Sensible exits per behavior category — used by the registry when an order sits
 * on an INACTIVE or unknown custom status so it can never get stuck
 * (CUSTOM_ORDER_STATUS_PLAN.md §8 graceful degradation, §14).
 */
export const FALLBACK_TRANSITIONS_BY_ACTS_AS: Record<
  ActsAsCategory,
  string[]
> = {
  pending: ["pending", "processing", "confirmed", "hold", "cancelled"],
  processing: ["processing", "confirmed", "hold", "cancelled"],
  in_courier: [
    "in_courier",
    "delivered",
    "completed",
    "pending_return",
    "returned",
    "damaged",
  ],
  delivered: ["delivered", "completed"],
  completed: [],
  cancelled: ["cancelled", "pending", "processing"],
  returned: ["returned", "completed", "damaged"],
  hold: ["hold", "pending", "processing", "confirmed", "cancelled"],
  other: ["other", "pending", "processing", "confirmed", "hold", "cancelled"],
};

/**
 * Smart defaults for the create-status dialog (plan §9.2) — pre-checked
 * multi-selects so the client only adjusts when they want something special.
 */
export const DEFAULT_AVAILABLE_FROM_BY_ACTS_AS: Record<
  ActsAsCategory,
  string[]
> = {
  pending: ["pending", "confirmed", "hold", "cancelled", "other"],
  processing: ["pending", "confirmed", "processing", "hold", "other"],
  in_courier: ["confirmed", "processing"],
  delivered: ["in_courier", "hand_delivery", "processing"],
  completed: ["delivered", "hand_delivery", "processing"],
  cancelled: ["pending", "confirmed", "processing", "hold", "not_responding"],
  returned: ["in_courier", "delivered", "pending_return"],
  hold: ["pending", "confirmed", "processing", "other"],
  other: ["pending", "confirmed", "processing", "hold", "other"],
};

export const DEFAULT_TRANSITIONS_TO_BY_ACTS_AS: Record<
  ActsAsCategory,
  string[]
> = {
  pending: [...BUILTIN_STATUS_TRANSITIONS.pending],
  processing: [...BUILTIN_STATUS_TRANSITIONS.processing],
  in_courier: [...BUILTIN_STATUS_TRANSITIONS.in_courier],
  delivered: ["completed"],
  completed: [],
  cancelled: ["pending", "processing"],
  returned: ["completed", "damaged"],
  hold: [...BUILTIN_STATUS_TRANSITIONS.hold],
  other: [...BUILTIN_STATUS_TRANSITIONS.other],
};

/**
 * Behavior categories an order may be moved to when it is UNLINKED from a
 * courier (admin undoing a courier submission — e.g. the customer refused the
 * parcel before/while it was with the courier).
 *
 * This is a deliberate, narrow exception to BUILTIN_STATUS_TRANSITIONS:
 * in_courier normally only exits forward (delivered/completed/returned/…),
 * because the Steadfast flow owns that status. Unlinking walks the order
 * BACKWARDS to a pre-courier state, so the normal forward matrix cannot
 * express it. Keyed off acts_as (not slugs) so custom statuses that act as
 * pending/confirmed/… are offered automatically.
 *
 * in_courier is excluded (you cannot unlink into courier), and so are the
 * post-courier outcomes (delivered/completed/returned/pending_return/damaged/
 * hand_delivery*) — those have their own stock, payment and SMS side effects
 * and stay reachable through the normal status update flow.
 */
export const COURIER_UNLINK_TARGET_ACTS_AS: BehaviorCategory[] = [
  "pending",
  "processing",
  "confirmed",
  "hold",
  "cancelled",
  "other",
];

/**
 * Pre-selected destination in the unlink dialog — the status an order sits in
 * immediately before courier submission (DEFAULT_AVAILABLE_FROM_BY_ACTS_AS
 * .in_courier's primary entry), so the common case is one click.
 */
export const DEFAULT_COURIER_UNLINK_TARGET =
  DEFAULT_AVAILABLE_FROM_BY_ACTS_AS.in_courier[0];

/**
 * acts_as values a custom status may NOT use (plan §10 deliberate restriction):
 * in_courier must only be set automatically by the Steadfast submission flow —
 * stock-reduction double-execution bugs live exactly here. hand_delivery /
 * hand_delivery_completed are equally stock-sensitive and are not offered
 * as acts_as options at all (built-in only).
 */
export const BLOCKED_ACTS_AS_FOR_CUSTOM: ActsAsCategory[] = ["in_courier"];

// Mock data - replace with actual API calls
export const mockOrderSources = [
  { _id: "1", name: "Website" },
  { _id: "2", name: "Facebook" },
  { _id: "3", name: "Phone Call" },
  { _id: "4", name: "WhatsApp" },
  { _id: "5", name: "Instagram" },
];

export const mockOrderTags = [
  { _id: "1", name: "Urgent" },
  { _id: "2", name: "Regular" },
  { _id: "3", name: "Bulk Order" },
  { _id: "4", name: "Gift" },
];

export const mockCustomerTags = [
  { _id: "1", name: "VIP" },
  { _id: "2", name: "New Customer" },
  { _id: "3", name: "Regular Customer" },
  { _id: "4", name: "Wholesale" },
];

export const mockProducts = [
  { _id: "1", name: "Premium Cotton T-Shirt", price: 599, stock: 50 },
  { _id: "2", name: "Navy Blue Tee", price: 799, stock: 30 },
  { _id: "3", name: "Sports Gear Set", price: 1299, stock: 20 },
  { _id: "4", name: "Summer Collection Dress", price: 999, stock: 15 },
];
