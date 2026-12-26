import { Types } from "mongoose";

export type ObjectId = Types.ObjectId | string;

// ----- ENUMS -----
export const DISCOUNT_TYPES = ["percentage", "amount", "none"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const PAYMENT_METHODS = ["cod", "bkash", "sslcommerz", "nagad"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

// Todo: Sajid Should delete those types
// Order Sources
export const ORDER_SOURCES = [
  "website",
  "mobile_app",
  "api",
  "admin_panel",
] as const;
export type OrderSource = (typeof ORDER_SOURCES)[number];

// Order Statuses
export const ORDER_STATUSES = [
  "pending",
  "processing",
  "confirmed",
  "hold",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PAYMENT_STATUSES = [
  "unpaid",
  "partial",
  "paid",
  "refunded",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const SALE_TYPES = ["normal", "cs_sell", "ts_sell"] as const;
export type SaleType = (typeof SALE_TYPES)[number];

export const COURIERS = [
  "steadfast",
  "redx",
  "pathao",
  "paperfly",
  "others",
] as const;
export type Courier = (typeof COURIERS)[number];

// ----- FACEBOOK AD TRACKING -----
export interface IFacebookAdTracking {
  ad_account_id?: string; // Facebook Ad Account ID (from utm_id or custom parameter)
  campaign_id?: string; // Facebook Campaign ID (from utm_campaign)
  adset_id?: string; // Facebook Ad Set ID (from utm_content)
  ad_id?: string; // Facebook Ad ID (from utm_term)
  click_id?: string; // Facebook Click ID (fbclid)
  captured_at?: Date; // When the tracking data was captured
}

// ----- COURIER UNLINK HISTORY -----
// One entry per "Unlink from Courier" action. Entries are appended, never
// replaced, so an order that goes to a courier several times keeps the full
// trail (see COURIER_UNLINK_TARGET_ACTS_AS in order-constants).
export interface ICourierUnlinkHistoryEntry {
  _id?: ObjectId;
  unlinked_at: Date;
  unlinked_by?: ObjectId | null;
  previous_status: string;
  new_status: string;
  previous_courier?: string | null;
  previous_courier_inv_id?: string | null;
  previous_consignment_id?: number | null;
  previous_tracking_code?: string | null;
  reason?: string | null;
}

// ----- ORDER ITEM -----
export interface IOrderItem {
  _id?: ObjectId;
  order_id: ObjectId;
  product_variant_id?: ObjectId | null;
  external_line_item_id?: string;
  external_product_id?: string;
  external_variation_id?: string;
  external_item_key?: string;
  woocommerce_variation_id?: ObjectId | null;
  shopify_variant_id?: ObjectId | null;
  mapping_status?: "mapped" | "unmapped" | "conflict" | "ignored";
  product_title_snapshot?: string;
  variant_title_snapshot?: string;
  sku_snapshot?: string;
  selected_attributes_snapshot?: unknown[];
  image_snapshot?: string;
  currency?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  subtotal_tax?: number;
  total_tax?: number;
  discount_type?: DiscountType;
  discount_amount?: number;
  grand_total: number;
  /** True when the item was added to an already-existing order (cross-sell) */
  is_cross_sell?: boolean;
  // 🎁 Spin & Win — set when this line was made free by a reward
  is_spin_reward_item?: boolean;
  spin_reward_discount?: number;
  spin_reward_free_quantity?: number;
  // 🎁 Campaign gift — bonus product line added with a campaign order
  is_campaign_gift?: boolean;
  // 🔹 Return tracking
  return_quantity?: number;
  return_reason?: string;
  return_date?: Date;
  return_status?: "none" | "requested" | "approved" | "rejected" | "completed";
}

// ----- ORDER -----
export interface IOrder {
  _id?: ObjectId;

  // customer
  shipping_address?: string;
  district?: string;
  thana?: string;
  delivery_location?: "inside_dhaka" | "outside_dhaka";
  user_ip?: string;
  order_type: "online" | "pos" | "pre_order" | "dashboard";
  source_channel?: "internal" | "woocommerce" | "shopify" | "custom" | "pos";
  connected_store_id?: ObjectId | null;
  source_store_name_snapshot?: string;
  external_order_id?: string;
  external_order_number?: string;
  external_order_url?: string;
  woo_status?: string;
  shopify_status?: string;
  shopify_financial_status?: string;
  shopify_fulfillment_status?: string;
  external_created_at?: Date;
  external_updated_at?: Date;
  external_payload_hash?: string;
  currency?: string;
  total_tax?: number;
  shipping_tax?: number;
  fee_total?: number;
  refunded_total?: number;
  external_payment_method_id?: string;
  external_payment_method_title?: string;
  external_transaction_id?: string;
  external_date_paid?: Date;
  sync_status?: "synced" | "pending" | "needs_review" | "error";
  sync_conflict_reason?: string;
  imported_at?: Date;
  last_synced_at?: Date;
  last_change_origin?:
    | "internal"
    | "woocommerce_webhook"
    | "shopify_webhook"
    | "courier";
  outbound_fulfillment_status?:
    | "pending"
    | "processing"
    | "succeeded"
    | "needs_review"
    | "failed";
  outbound_fulfillment_trigger?:
    | "steadfast_webhook"
    | "pathao_webhook"
    | "manual_status_update";
  outbound_fulfillment_requested_at?: Date;
  outbound_fulfillment_synced_at?: Date;
  outbound_fulfillment_error?: string;
  external_fulfillment_ids?: string[];
  customer_snapshot?: {
    external_customer_id?: string;
    name?: string;
    phone?: string;
    email?: string;
    billing_address?: Record<string, unknown>;
    shipping_address?: Record<string, unknown>;
  };
  pos_id?: ObjectId; // ref pos._id
  pre_order_id?: ObjectId; // ref preOrder._id

  // classification (FKs)
  order_source?: ObjectId | null; // ref orderSource._id
  order_tag?: ObjectId | null; // ref orderTag._id
  customer_tag?: ObjectId | null; // ref customerTag._id

  // status & payment
  is_duplicate?: boolean;
  order_status: string; // free text now
  order_status_added_at?: Date; // timestamp when status was last updated
  customer_confirmed_at?: Date;
  confirmed_at?: Date; // when the order was last moved into "confirmed"
  confirmation_method?: "admin" | "customer_otp" | "ivr";
  payment_method: ObjectId; // ref paymentMethod._id
  payment_status?: PaymentStatus;

  // notes (now handled by separate OrderNote schema)
  attachment?: string | null;
  reference_no?: string | null;

  // invoice & assignment
  invoice_id?: string | null;
  courier_submitted_at?: Date | null;
  assigned_to?: ObjectId | null;
  assign_by?: ObjectId | null;
  assigned_at?: Date | null;

  // courier
  selected_delivery_option?: ObjectId | null; // ref deliveryOption._id
  courier?: Courier | null;
  courier_inv_id?: string | null;
  courier_status?: string | null;

  // courier unlink tracking (append-only audit trail)
  courier_unlinked?: boolean;
  courier_unlinked_at?: Date | null;
  courier_unlink_history?: ICourierUnlinkHistoryEntry[];

  // money
  transaction_id?: string | null;
  shipping_charge?: number;
  subtotal: number;
  discount_type?: DiscountType;
  discount_amount?: number;
  grand_total: number;

  advance_payment?: number;
  due_amount?: number;
  paid_amount?: number;
  courier_charge_to_me?: number;

  // coupon & audit
  coupon_id?: ObjectId | null;
  coupon_code?: string | null;
  coupon_discount_type?: "percentage" | "amount" | null;
  coupon_discount_amount?: number;
  coupon_amount?: number;
  // Original subtotal before any discounts (for displaying price breakdown)
  original_subtotal?: number;
  // Offer discount from offer_products (customer offers based on phone number)
  offer_discount_amount?: number;
  created_by?: ObjectId | null;

  // Payment gateway data
  payment_gateway_data?: {
    gateway?: string;
    payment_id?: string;
    redirect_url?: string;
  };

  // Payment details for successful transactions
  payment_details?: {
    gateway?: string;
    transaction_id?: string;
    payment_id?: string;
    amount?: number;
    currency?: string;
    payment_time?: Date;
    raw_response?: any;
  };

  // Steadfast delivery fields
  steadfast_consignment_id?: number;
  steadfast_invoice_id?: string;
  steadfast_tracking_code?: string;
  steadfast_tracking_link?: string;
  steadfast_status?: string;
  steadfast_sent_at?: Date;
  steadfast_last_event_at?: Date;
  steadfast_return_request?: {
    cancel_request_id?: number;
    reason_id?: number;
    note?: string | null;
    requested_at?: Date;
    source?: string;
  };
  steadfast_checked_at?: Date;
  steadfast_sync_error?: string;
  steadfast_sync_error_at?: Date;
  steadfast_send_error?: string | null;
  steadfast_send_error_at?: Date | null;
  steadfast_account_id?: string | null;

  // Pathao delivery fields
  pathao_consignment_id?: string;
  pathao_merchant_order_id?: string;
  pathao_status?: string;
  pathao_account_id?: string;
  pathao_store_id?: string;
  pathao_delivery_fee?: number;
  pathao_collected_amount?: number;
  pathao_payment_invoice_id?: string;
  pathao_return_consignment_id?: string;
  pathao_sent_at?: Date;
  pathao_last_event_at?: Date;
  pathao_send_started_at?: Date;
  pathao_location?: {
    city_id: number;
    city_name?: string;
    zone_id: number;
    zone_name?: string;
    area_id?: number;
    area_name?: string;
    environment?: "live" | "sandbox";
    updated_at?: Date;
    updated_by?: Types.ObjectId | string;
  };

  // Delivery completion tracking
  delivered_at?: Date;
  completed_at?: Date;
  cancelled_at?: Date;
  pending_return_initiated_at?: Date;
  partially_returned_at?: Date;
  returned_at?: Date;
  damaged_at?: Date;
  cancel_reason?: ObjectId;
  cancel_note?: string;

  // Return tracking fields
  return_amount?: number;
  return_note?: string;
  return_processed_by?: ObjectId;
  return_processed_at?: Date;

  // relations
  items?: IOrderItem[];

  // Follow-up tracking fields (for hold status)
  follow_up_date?: Date;
  follow_up_note?: string;
  hold_reason?: string;
  hold_set_by?: ObjectId;
  hold_set_at?: Date;

  // Print tracking
  is_printed?: boolean;
  printed_at?: Date;
  printed_by?: ObjectId;

  // COD Change tracking
  cod_change?: boolean;
  cod_changed_at?: Date;
  cod_change_approved?: boolean;
  cod_change_approved_at?: Date;
  cod_change_approved_by?: ObjectId;

  // Last update tracking
  last_updated_by?: ObjectId;
  last_updated_at?: Date;

  // Agent incentive tracking
  sale_type?: SaleType;
  has_additional_products?: boolean;
  additional_products_amount?: number;

  // Bump order tracking
  is_bump_order?: boolean;
  parent_order_id?: ObjectId | null;

  // Earned offers from this order (to show on success page)
  earned_offers?: Array<{
    title: string;
    description?: string;
    offer_type: "percentage" | "value" | "free_delivery";
    value: number;
    validity?: number;
    offer_image?: string;
    expires_at?: Date;
    source_product_id: ObjectId;
    products: Array<{
      _id: ObjectId;
      title: string;
      slug: string;
      images?: string[];
      regular_price: number;
      special_price?: number;
    }>;
  }>;

  // 🔹 Facebook Ad Tracking
  facebook_tracking?: IFacebookAdTracking;

  // 🎁 Spin & Win reward applied to this order.
  // `has_spin_reward` is a denormalised, indexed flag so the order list
  // can filter on it without unwinding the sub-document.
  has_spin_reward?: boolean;
  spin_reward?: ISpinRewardOnOrder;

  createdAt?: Date;
  updatedAt?: Date;
}

/** Snapshot of the Spin & Win reward consumed by an order. */
export interface ISpinRewardOnOrder {
  customer_reward_id: ObjectId;
  reward_code: string;
  campaign_id: ObjectId;
  campaign_name: string;
  reward_type: "percentage" | "fixed" | "free_product" | "free_shipping";
  reward_label: string;
  /** Monetary discount applied to the merchandise subtotal. */
  discount_amount: number;
  /** True when the reward waived the delivery charge. */
  free_delivery?: boolean;
  /** Merchandise subtotal before the reward was applied. */
  original_subtotal: number;
  // Free-product rewards only
  free_product_id?: ObjectId | null;
  free_product_title?: string;
  free_product_quantity?: number;
}
