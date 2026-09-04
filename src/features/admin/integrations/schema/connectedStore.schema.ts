import mongoose, { Schema, type Document, type Model } from "mongoose";

export type ConnectedStoreStatus =
  | "connecting"
  | "syncing"
  | "active"
  | "paused"
  | "auth_error"
  | "sync_error"
  | "disconnected";

export interface IConnectedStore extends Document {
  _id: mongoose.Types.ObjectId;
  display_name: string;
  platform: "woocommerce" | "shopify" | "custom";
  normalized_url: string;
  status: ConnectedStoreStatus;
  is_active: boolean;
  public_webhook_key: string;
  currency?: string;
  timezone?: string;
  wc_version?: string;
  wp_version?: string;
  shopify_shop_id?: string;
  shopify_primary_domain?: string;
  api_version: string;
  credential_id?: mongoose.Types.ObjectId;
  initial_sync: {
    products: "pending" | "running" | "complete" | "failed";
    orders: "webhook_only";
  };
  product_last_sync_at?: Date;
  order_last_sync_at?: Date;
  last_webhook_at?: Date;
  last_reconciled_at?: Date;
  last_error_code?: string;
  last_error_message?: string;
  connected_by?: mongoose.Types.ObjectId;
  connected_at?: Date;
  disconnected_at?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const connectedStoreSchema = new Schema<IConnectedStore>(
  {
    display_name: { type: String, required: true, trim: true, maxlength: 150 },
    platform: {
      type: String,
      enum: ["woocommerce", "shopify", "custom"],
      required: true,
      index: true,
    },
    normalized_url: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },
    status: {
      type: String,
      enum: [
        "connecting",
        "syncing",
        "active",
        "paused",
        "auth_error",
        "sync_error",
        "disconnected",
      ],
      default: "connecting",
      index: true,
    },
    // Operational availability is intentionally separate from connection
    // health. An inactive store keeps receiving catalog webhooks but cannot
    // create or update centralized orders.
    is_active: { type: Boolean, default: true, index: true },
    public_webhook_key: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    currency: { type: String, uppercase: true, trim: true },
    timezone: { type: String, trim: true },
    wc_version: { type: String, trim: true },
    wp_version: { type: String, trim: true },
    shopify_shop_id: { type: String, trim: true },
    shopify_primary_domain: { type: String, trim: true },
    api_version: { type: String, default: "wc/v3" },
    credential_id: { type: Schema.Types.ObjectId, ref: "StoreCredential" },
    initial_sync: {
      products: {
        type: String,
        enum: ["pending", "running", "complete", "failed"],
        default: "pending",
      },
      orders: {
        type: String,
        enum: ["webhook_only"],
        default: "webhook_only",
      },
    },
    product_last_sync_at: { type: Date, index: true },
    order_last_sync_at: { type: Date, index: true },
    last_webhook_at: Date,
    last_reconciled_at: Date,
    last_error_code: { type: String, maxlength: 100 },
    last_error_message: { type: String, maxlength: 1000 },
    connected_by: { type: Schema.Types.ObjectId, ref: "Admins" },
    connected_at: Date,
    disconnected_at: Date,
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        const { public_webhook_key: _key, __v: _version, ...safe } = ret;
        return safe;
      },
    },
  },
);

connectedStoreSchema.index(
  { platform: 1, normalized_url: 1 },
  { unique: true },
);
connectedStoreSchema.index({ status: 1, platform: 1 });
connectedStoreSchema.index({ is_active: 1, platform: 1 });

export const ConnectedStoreModel: Model<IConnectedStore> =
  (mongoose.models.ConnectedStore as Model<IConnectedStore>) ||
  mongoose.model<IConnectedStore>("ConnectedStore", connectedStoreSchema);
