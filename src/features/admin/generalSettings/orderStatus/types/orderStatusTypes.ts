import type {
  ActsAsCategory,
  BehaviorCategory,
} from "@/features/admin/orders/constants/order-constants";

export type {
  ActsAsCategory,
  BehaviorCategory,
} from "@/features/admin/orders/constants/order-constants";

/**
 * Custom order status (Settings → Order Settings → Order Statuses).
 * The slug is what gets stored on `order.order_status`; everything else
 * drives display + hierarchy. See CUSTOM_ORDER_STATUS_PLAN.md §6.
 */
export interface IOrderStatus {
  _id?: string;
  /** Display label, e.g. "Waiting for Pickup" — freely renameable */
  name: string;
  /** snake_case identifier stored on orders — immutable after create */
  slug: string;
  /** Hex color, e.g. "#6366F1" — bg/text derived */
  color: string;
  /** Optional emoji, e.g. "🚚" */
  icon?: string;
  /** Business-behavior category this status behaves like */
  acts_as: ActsAsCategory;
  /** Status slugs allowed to transition INTO this status (inbound edges) */
  available_from: string[];
  /** Status slugs this status can move to (outbound edges) */
  transitions_to: string[];
  /** Position in tab buttons & dropdowns (customs sort after built-ins) */
  sort_order: number;
  is_active: boolean;
  /** Always false on customs (future-proofing) */
  is_system: boolean;
  /** Maintained on status assignment — powers the delete guard */
  usage_count: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}

export interface IOrderStatusResponse {
  success: boolean;
  data: IOrderStatus | IOrderStatus[] | null;
  message?: string;
}

/** Status count entry used by tab buttons / usage dialogs */
export interface IOrderStatusUsage {
  slug: string;
  count: number;
}
