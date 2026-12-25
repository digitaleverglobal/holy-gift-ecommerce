import mongoose, { Schema, Model, Document } from "mongoose";
import {
  COURIERS,
  DISCOUNT_TYPES,
  ICourierUnlinkHistoryEntry,
  IOrder,
  IOrderItem,
  PAYMENT_STATUSES,
  SALE_TYPES,
  IFacebookAdTracking,
} from "../types/orderType";
import { ICustomerDoc } from "../../customer/types/customerType";
import { validateOrderStatus } from "@/features/admin/generalSettings/orderStatus/lib/validateOrderStatus";

export interface IOrderDoc extends Omit<IOrder, "items">, Document {
  _id: mongoose.Types.ObjectId;
  device_id?: string;
  customer: mongoose.Types.ObjectId | ICustomerDoc | null; // relation to Customer
}
export interface IOrderItemDoc extends Omit<IOrderItem, "_id">, Document {
  _id: mongoose.Types.ObjectId;
}

// ----- ORDER ITEM SCHEMA -----
const OrderItemSchema = new Schema<IOrderItemDoc>(
  {
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    product_variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      default: null,
    },
    external_line_item_id: { type: String },
    external_product_id: { type: String },
    external_variation_id: { type: String },
    external_item_key: { type: String },
    woocommerce_variation_id: {
      type: Schema.Types.ObjectId,
      ref: "WooCommerceVariation",
    },
    shopify_variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ShopifyVariant",
    },
    mapping_status: {
      type: String,
      enum: ["mapped", "unmapped", "conflict", "ignored"],
      default: "mapped",
    },
    product_title_snapshot: { type: String },
    variant_title_snapshot: { type: String },
    sku_snapshot: { type: String },
    selected_attributes_snapshot: { type: [Schema.Types.Mixed], default: [] },
    image_snapshot: { type: String },
    currency: { type: String, uppercase: true, default: "BDT" },

    quantity: { type: Number, required: true, min: 1 },
    unit_price: { type: Number, required: true, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    subtotal_tax: { type: Number, default: 0, min: 0 },
    discount_type: { type: String, enum: DISCOUNT_TYPES, default: "none" },
    discount_amount: { type: Number, default: 0, min: 0 },
    grand_total: { type: Number, required: true, min: 0 },
    total_tax: { type: Number, default: 0, min: 0 },

    // 🔹 Cross-sell tracking
    // Set when an agent adds this item to an order that already existed, which
    // is also what flags the order itself as sale_type "cs_sell". Items written
    // before this field existed fall back to a timestamp comparison in the
    // Order Items report.
    is_cross_sell: { type: Boolean, default: false },

    // 🎁 Spin & Win — marks the line item a reward made free, so the
    // admin can see the ৳0 price was a reward and not a manual edit.
    is_spin_reward_item: { type: Boolean, default: false },
    spin_reward_discount: { type: Number, default: 0, min: 0 },
    spin_reward_free_quantity: { type: Number, default: 0, min: 0 },

    // 🎁 Campaign gift — marks the bonus product line added automatically
    // with a campaign order at the campaign's configured gift price.
    is_campaign_gift: { type: Boolean, default: false },

    // 🔹 Return tracking
    return_quantity: { type: Number, default: 0, min: 0 },
    return_reason: { type: String },
    return_date: { type: Date },
    return_status: {
      type: String,
      enum: ["none", "requested", "approved", "rejected", "completed"],
      default: "none",
    },
  },
  { timestamps: true },
);

// ----- COURIER UNLINK HISTORY SCHEMA -----
// One entry per unlink event. Append-only: the unlink API always $push-es, so
// an order that is submitted to a courier and unlinked again keeps every past
// event for reporting/auditing.
const CourierUnlinkHistorySchema = new Schema<ICourierUnlinkHistoryEntry>(
  {
    unlinked_at: { type: Date, required: true, default: Date.now },
    unlinked_by: { type: Schema.Types.ObjectId, ref: "Admins" },
    previous_status: { type: String, required: true },
    new_status: { type: String, required: true },
    previous_courier: { type: String },
    previous_courier_inv_id: { type: String },
    previous_consignment_id: { type: Number },
    previous_tracking_code: { type: String },
    reason: { type: String, maxlength: 500 },
  },
  { _id: true, timestamps: false },
);

// ----- PATHAO LOCATION SCHEMA -----
// Pathao's own city / zone / area for the recipient, picked by staff on the
// order page and sent as recipient_city / recipient_zone / recipient_area.
const PathaoLocationSchema = new Schema(
  {
    city_id: { type: Number, required: true },
    city_name: { type: String },
    zone_id: { type: Number, required: true },
    zone_name: { type: String },
    area_id: { type: Number },
    area_name: { type: String },
    // IDs differ between Pathao's live and sandbox environments.
    environment: { type: String, enum: ["live", "sandbox"], default: "live" },
    updated_at: { type: Date },
    updated_by: { type: Schema.Types.ObjectId, ref: "Admins" },
  },
  { _id: false },
);

// ----- ORDER SCHEMA -----
const OrderSchema = new Schema<IOrderDoc>(
  {
    customer: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
      index: true,
    },
    customer_snapshot: {
      external_customer_id: String,
      name: String,
      phone: String,
      email: String,
      billing_address: Schema.Types.Mixed,
      shipping_address: Schema.Types.Mixed,
    },
    shipping_address: { type: String },
    district: { type: String },
    thana: { type: String },
    delivery_location: {
      type: String,
      enum: ["inside_dhaka", "outside_dhaka"],
      default: "outside_dhaka",
    },
    user_ip: { type: String },
    order_type: {
      type: String,
      enum: ["online", "pos", "pre_order", "dashboard"],
      default: "online",
    },
    source_channel: {
      type: String,
      enum: ["internal", "woocommerce", "shopify", "custom", "pos"],
      default: "internal",
      index: true,
    },
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      default: null,
      index: true,
    },
    source_store_name_snapshot: String,
    external_order_id: String,
    external_order_number: String,
    external_order_url: String,
    woo_status: { type: String, index: true },
    shopify_status: { type: String, index: true },
    shopify_financial_status: { type: String, index: true },
    shopify_fulfillment_status: { type: String, index: true },
    external_created_at: Date,
    external_updated_at: Date,
    external_payload_hash: String,
    currency: { type: String, uppercase: true, default: "BDT" },
    total_tax: { type: Number, default: 0, min: 0 },
    shipping_tax: { type: Number, default: 0, min: 0 },
    fee_total: { type: Number, default: 0, min: 0 },
    refunded_total: { type: Number, default: 0, min: 0 },
    external_payment_method_id: String,
    external_payment_method_title: String,
    external_transaction_id: String,
    external_date_paid: Date,
    sync_status: {
      type: String,
      enum: ["synced", "pending", "needs_review", "error"],
      default: "synced",
      index: true,
    },
    sync_conflict_reason: String,
    imported_at: Date,
    last_synced_at: Date,
    last_change_origin: {
      type: String,
      enum: [
        "internal",
        "woocommerce_webhook",
        "shopify_webhook",
        "courier",
      ],
      default: "internal",
    },
    outbound_fulfillment_status: {
      type: String,
      enum: ["pending", "processing", "succeeded", "needs_review", "failed"],
      index: true,
    },
    outbound_fulfillment_trigger: {
      type: String,
      enum: ["steadfast_webhook", "pathao_webhook", "manual_status_update"],
    },
    outbound_fulfillment_requested_at: Date,
    outbound_fulfillment_synced_at: Date,
    outbound_fulfillment_error: { type: String, maxlength: 2000 },
    external_fulfillment_ids: { type: [String], default: undefined },
    pos_id: { type: Schema.Types.ObjectId, ref: "POSSession" }, // for pos orders
    pre_order_id: { type: Schema.Types.ObjectId, ref: "PreOrder" }, // for pre-orders

    // classification (FK refs)
    order_source: { type: Schema.Types.ObjectId, ref: "OrderSource" },
    order_tag: { type: Schema.Types.ObjectId, ref: "OrderTag" },
    customer_tag: { type: Schema.Types.ObjectId, ref: "CustomerTag" },

    // status & payment
    is_duplicate: { type: Boolean, default: false },
    order_status: {
      type: String,
      required: true,
      index: true,
      validate: {
        validator: validateOrderStatus,
        message: "Invalid order status",
      },
    },
    order_status_added_at: { type: Date, default: Date.now, index: true },
    customer_confirmed_at: { type: Date },
    // When the order was last moved into "confirmed" (any path: admin, OTP, IVR, POS, pre-order)
    confirmed_at: { type: Date, index: true },
    confirmation_method: {
      type: String,
      enum: ["admin", "customer_otp", "ivr"],
    },
    payment_method: {
      type: Schema.Types.ObjectId,
      ref: "PaymentMethod",
      required: false,
      default: null,
    },
    payment_status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "unpaid",
      index: true,
    },

    // notes (now handled by separate OrderNote schema)
    attachment: { type: String },
    reference_no: { type: String, index: true },
    invoice_id: { type: String, index: true },

    // assignment
    courier_submitted_at: { type: Date },
    assigned_to: { type: Schema.Types.ObjectId, ref: "Admins" },
    assign_by: { type: Schema.Types.ObjectId, ref: "Admins" },
    assigned_at: { type: Date },

    // courier
    selected_delivery_option: {
      type: Schema.Types.ObjectId,
      ref: "DeliveryOption",
      default: null,
    },
    device_id: { type: String },
    courier: { type: String, enum: [...COURIERS, "others"], default: "others" },
    courier_inv_id: { type: String },
    courier_status: { type: String },

    // courier unlink tracking (permanent — survives later re-submissions)
    courier_unlinked: { type: Boolean, default: false, index: true },
    courier_unlinked_at: { type: Date },
    courier_unlink_history: {
      type: [CourierUnlinkHistorySchema],
      default: undefined,
    },

    // money
    transaction_id: { type: String, index: true },
    shipping_charge: { type: Number, default: 0, min: 0 },
    subtotal: { type: Number, required: true, min: 0 },
    discount_type: { type: String, enum: DISCOUNT_TYPES, default: "none" },
    discount_amount: { type: Number, default: 0, min: 0 },
    grand_total: { type: Number, required: true, min: 0 },

    advance_payment: { type: Number, default: 0, min: 0 },
    due_amount: { type: Number, default: 0, min: 0 },
    paid_amount: { type: Number, default: 0, min: 0 },
    courier_charge_to_me: { type: Number, default: 0, min: 0 },

    coupon_id: { type: Schema.Types.ObjectId, ref: "Coupon" },
    coupon_code: { type: String },
    coupon_discount_type: { type: String, enum: ["percentage", "amount"] },
    coupon_discount_amount: { type: Number, default: 0, min: 0 },
    coupon_amount: { type: Number, default: 0, min: 0 },
    // Original subtotal before any discounts (for displaying price breakdown)
    original_subtotal: { type: Number, default: 0, min: 0 },
    // Offer discount from offer_products (customer offers based on phone number)
    offer_discount_amount: { type: Number, default: 0, min: 0 },
    created_by: { type: Schema.Types.ObjectId, ref: "Admins" },

    // Payment gateway data
    payment_gateway_data: {
      gateway: { type: String },
      payment_id: { type: String },
      redirect_url: { type: String },
    },

    // Payment details for successful transactions
    payment_details: {
      gateway: { type: String },
      transaction_id: { type: String },
      payment_id: { type: String },
      amount: { type: Number },
      currency: { type: String },
      payment_time: { type: Date },
      raw_response: { type: Schema.Types.Mixed },
    },

    // Steadfast delivery fields
    steadfast_consignment_id: { type: Number },
    steadfast_invoice_id: { type: String }, // Invoice ID sent to Steadfast (for retry consistency)
    steadfast_tracking_code: { type: String },
    // Public tracking page from Steadfast (https://steadfast.com.bd/tl/...);
    // its token is not the tracking code, so it cannot be rebuilt from it
    steadfast_tracking_link: { type: String },
    steadfast_status: { type: String },
    steadfast_sent_at: { type: Date },
    steadfast_last_event_at: { type: Date }, // event time of the newest Steadfast status applied
    // Open Steadfast cancellation request (courier_status "return_request").
    // Cleared when the next Steadfast delivery status replaces courier_status.
    steadfast_return_request: {
      cancel_request_id: { type: Number },
      reason_id: { type: Number },
      note: { type: String },
      requested_at: { type: Date },
      source: { type: String }, // "webhook" or "excel_backfill"
    },
    steadfast_checked_at: { type: Date },
    // Last failed status check (cleared by a successful one), for finding stuck orders
    steadfast_sync_error: { type: String },
    steadfast_sync_error_at: { type: Date },
    // Last failed attempt to send this order to Steadfast (cleared on success)
    steadfast_send_error: { type: String },
    steadfast_send_error_at: { type: Date },
    // Steadfast account the order was booked with (written by the booking routes).
    steadfast_account_id: { type: String, default: null }, // last time the scheduled sync read the live Steadfast status

    // Pathao delivery fields
    pathao_consignment_id: { type: String },
    pathao_merchant_order_id: { type: String }, // merchant_order_id sent to Pathao
    pathao_status: { type: String }, // last Pathao webhook event, e.g. "order.in-transit"
    pathao_account_id: { type: String },
    pathao_store_id: { type: String },
    pathao_delivery_fee: { type: Number },
    pathao_collected_amount: { type: Number },
    pathao_payment_invoice_id: { type: String },
    pathao_return_consignment_id: { type: String },
    pathao_sent_at: { type: Date },
    pathao_last_event_at: { type: Date }, // timestamp of the newest webhook applied
    // Set while a send is in flight so two requests cannot create two parcels.
    pathao_send_started_at: { type: Date },
    pathao_location: { type: PathaoLocationSchema, default: undefined },

    // Delivery completion tracking
    delivered_at: { type: Date },
    completed_at: { type: Date },
    cancelled_at: { type: Date },
    // Set by the courier webhooks; were silently dropped before being declared.
    pending_return_initiated_at: { type: Date },
    partially_returned_at: { type: Date },
    returned_at: { type: Date },
    damaged_at: { type: Date },
    cancel_reason: { type: Schema.Types.ObjectId, ref: "CancelReason" },
    cancel_note: { type: String },

    // Return tracking fields
    return_amount: { type: Number, default: 0, min: 0 },
    return_note: { type: String },
    return_processed_by: { type: Schema.Types.ObjectId, ref: "Admins" },
    return_processed_at: { type: Date },

    // Follow-up tracking fields (for hold status)
    follow_up_date: { type: Date },
    follow_up_note: { type: String },
    hold_reason: { type: String },
    hold_set_by: { type: Schema.Types.ObjectId, ref: "Admins" },
    hold_set_at: { type: Date },

    // Print tracking
    is_printed: { type: Boolean, default: false },
    printed_at: { type: Date },
    printed_by: { type: Schema.Types.ObjectId, ref: "Admins" },

    // COD Change tracking
    cod_change: { type: Boolean, default: false, index: true },
    cod_changed_at: { type: Date },
    cod_change_approved: { type: Boolean, default: false, index: true },
    cod_change_approved_at: { type: Date },
    cod_change_approved_by: { type: Schema.Types.ObjectId, ref: "Admins" },

    // Last update tracking
    last_updated_by: { type: Schema.Types.ObjectId, ref: "Admins" },
    last_updated_at: { type: Date },

    // Agent incentive tracking
    sale_type: {
      type: String,
      enum: [...SALE_TYPES],
      default: "normal",
      index: true,
    },
    has_additional_products: {
      type: Boolean,
      default: false,
    },
    additional_products_amount: {
      type: Number,
      default: 0,
      min: [0, "Additional products amount cannot be negative"],
    },

    // Bump order tracking
    is_bump_order: {
      type: Boolean,
      default: false,
      index: true,
    },
    parent_order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      index: true,
    },

    // Earned offers from this order (to show on success page)
    earned_offers: [
      {
        title: { type: String },
        description: { type: String },
        offer_type: {
          type: String,
          enum: ["percentage", "value", "free_delivery"],
        },
        value: { type: Number },
        validity: { type: Number },
        expires_at: { type: Date },
        source_product_id: { type: Schema.Types.ObjectId },
        products: [
          {
            _id: { type: Schema.Types.ObjectId },
            title: { type: String },
            slug: { type: String },
            images: [String],
            regular_price: { type: Number },
            special_price: { type: Number },
          },
        ],
      },
    ],

    // ═══════════════════════════════════════════════════════════════
    // 🎁 Spin & Win reward
    // ═══════════════════════════════════════════════════════════════
    // Indexed boolean so the order list can filter Spin & Win orders
    // cheaply; the sub-document carries the full audit snapshot.
    has_spin_reward: { type: Boolean, default: false, index: true },
    spin_reward: {
      customer_reward_id: {
        type: Schema.Types.ObjectId,
        ref: "CustomerReward",
      },
      reward_code: { type: String },
      campaign_id: { type: Schema.Types.ObjectId, ref: "SpinCampaign" },
      campaign_name: { type: String },
      reward_type: {
        type: String,
        enum: ["percentage", "fixed", "free_product", "free_shipping"],
      },
      reward_label: { type: String },
      discount_amount: { type: Number, default: 0, min: 0 },
      free_delivery: { type: Boolean, default: false },
      original_subtotal: { type: Number, default: 0, min: 0 },
      free_product_id: { type: Schema.Types.ObjectId, ref: "Product" },
      free_product_title: { type: String },
      free_product_quantity: { type: Number, default: 0, min: 0 },
    },

    // Facebook Ad Tracking
    facebook_tracking: {
      ad_account_id: { type: String },
      campaign_id: { type: String },
      adset_id: { type: String },
      ad_id: { type: String },
      click_id: { type: String }, // fbclid
      captured_at: { type: Date, default: Date.now },
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Virtual items
OrderSchema.virtual("items", {
  ref: "OrderItem",
  localField: "_id",
  foreignField: "order_id",
});

// Indexes for performance optimization
OrderSchema.index({ createdAt: -1 });
OrderSchema.index({ customer: 1, createdAt: -1 });
OrderSchema.index({ phone: 1, createdAt: -1 });

// Status and assignment indexes for filtering
OrderSchema.index({ order_status: 1, createdAt: -1 });
OrderSchema.index({ assigned_to: 1, createdAt: -1 });
OrderSchema.index({ assigned_to: 1, order_status: 1, createdAt: -1 }); // Compound for common queries
OrderSchema.index({ last_updated_by: 1 }); // Index for last updated by admin

// Location and courier indexes
OrderSchema.index({ district: 1 });
OrderSchema.index({ thana: 1 });
OrderSchema.index({ courier: 1 });
OrderSchema.index({ courier_status: 1 });
// "Previously unlinked" reporting — the flag is queried together with the
// default createdAt range on the orders page.
OrderSchema.index({ courier_unlinked: 1, createdAt: -1 });

// Payment and status tracking
OrderSchema.index({ is_printed: 1 });
OrderSchema.index({ order_source: 1 });
OrderSchema.index({ order_tag: 1 });

// Date range queries
OrderSchema.index({ courier_submitted_at: -1 });
OrderSchema.index({ steadfast_sent_at: -1 });
OrderSchema.index({ pathao_consignment_id: 1 }, { sparse: true });
// Steadfast webhook looks orders up by consignment ID
OrderSchema.index({ steadfast_consignment_id: 1 }, { sparse: true });
OrderSchema.index({ pathao_merchant_order_id: 1 }, { sparse: true });
OrderSchema.index({ delivered_at: -1 });
OrderSchema.index({ follow_up_date: 1 }); // For hold follow-up queries

// Agent incentive indexes
OrderSchema.index({ assigned_to: 1, sale_type: 1, createdAt: -1 }); // For agent reports
OrderSchema.index(
  { connected_store_id: 1, external_order_id: 1 },
  {
    unique: true,
    partialFilterExpression: {
      connected_store_id: { $type: "objectId" },
      external_order_id: { $type: "string" },
    },
  },
);
OrderSchema.index({ connected_store_id: 1, woo_status: 1, createdAt: -1 });
OrderSchema.index({ connected_store_id: 1, shopify_status: 1, createdAt: -1 });
OrderSchema.index({ connected_store_id: 1, sync_status: 1, createdAt: -1 });

OrderItemSchema.index(
  { order_id: 1, external_line_item_id: 1 },
  {
    unique: true,
    partialFilterExpression: { external_line_item_id: { $type: "string" } },
  },
);

// Bump order indexes
OrderSchema.index({ is_bump_order: 1 });
OrderSchema.index({ parent_order_id: 1 });

// Spin & Win indexes — order list filter + reward-to-order traceability
OrderSchema.index({ has_spin_reward: 1, createdAt: -1 });
OrderSchema.index({ "spin_reward.reward_type": 1 });
OrderSchema.index({ "spin_reward.customer_reward_id": 1 });

// Facebook Ad Tracking indexes
OrderSchema.index({ "facebook_tracking.ad_account_id": 1 });
OrderSchema.index({ "facebook_tracking.campaign_id": 1 });
OrderSchema.index({ "facebook_tracking.adset_id": 1 });
OrderSchema.index({ "facebook_tracking.ad_id": 1 });
OrderSchema.index({ "facebook_tracking.click_id": 1 });

// Orders created already in "confirmed" (dashboard create, make-confirm,
// bulk-confirm, import) never pass through a status-update route, so stamp
// confirmed_at here. Existing orders that move into "confirmed" are stamped
// by their update routes.
OrderSchema.pre("save", function (next) {
  if (this.isNew && this.order_status === "confirmed" && !this.confirmed_at) {
    this.confirmed_at = this.order_status_added_at ?? new Date();
  }
  next();
});

export const OrderModel: Model<IOrderDoc> =
  mongoose.models.Order || mongoose.model<IOrderDoc>("Order", OrderSchema);

export const OrderItemModel: Model<IOrderItemDoc> =
  mongoose.models.OrderItem ||
  mongoose.model<IOrderItemDoc>("OrderItem", OrderItemSchema);
