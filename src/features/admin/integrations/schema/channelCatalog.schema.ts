import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IWooCommerceProduct extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  platform: "woocommerce" | "shopify" | "custom";
  external_product_id: string;
  name: string;
  slug?: string;
  product_type?: string;
  status?: string;
  is_active: boolean;
  sku?: string;
  permalink?: string;
  images: unknown[];
  regular_price?: number;
  sale_price?: number;
  price?: number;
  manage_stock?: boolean;
  stock_quantity?: number | null;
  stock_status?: string;
  categories: unknown[];
  external_modified_gmt?: Date;
  raw_payload: unknown;
  payload_hash: string;
  sync_generation?: string;
  last_synced_at: Date;
  archived_at?: Date;
}

export interface IWooCommerceVariation extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  woocommerce_product_id: mongoose.Types.ObjectId;
  platform: "woocommerce" | "shopify" | "custom";
  external_product_id: string;
  external_variant_id?: string;
  external_item_key: string;
  sku?: string;
  global_unique_id?: string;
  attributes: unknown[];
  images: unknown[];
  regular_price?: number;
  sale_price?: number;
  price?: number;
  manage_stock?: boolean;
  stock_quantity?: number | null;
  stock_status?: string;
  status?: string;
  external_modified_gmt?: Date;
  raw_payload: unknown;
  payload_hash: string;
  sync_generation?: string;
  last_synced_at: Date;
  archived_at?: Date;
}

export interface IShopifyProduct extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  platform: "shopify";
  external_product_id: string;
  admin_graphql_id: string;
  name: string;
  handle?: string;
  product_type?: string;
  vendor?: string;
  status?: string;
  is_active: boolean;
  online_store_url?: string;
  images: unknown[];
  price?: number;
  regular_price?: number;
  stock_quantity?: number | null;
  variants_count: number;
  external_updated_at?: Date;
  raw_payload: unknown;
  payload_hash: string;
  sync_generation?: string;
  last_synced_at: Date;
  archived_at?: Date;
}

export interface IShopifyVariant extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  shopify_product_id: mongoose.Types.ObjectId;
  platform: "shopify";
  external_product_id: string;
  external_variant_id: string;
  admin_graphql_id: string;
  external_item_key: string;
  title?: string;
  sku?: string;
  barcode?: string;
  selected_options: unknown[];
  images: unknown[];
  price?: number;
  compare_at_price?: number;
  inventory_quantity?: number | null;
  inventory_item_id?: string;
  inventory_tracked?: boolean;
  external_updated_at?: Date;
  raw_payload: unknown;
  payload_hash: string;
  sync_generation?: string;
  last_synced_at: Date;
  archived_at?: Date;
}

const wooCommerceProductSchema = new Schema<IWooCommerceProduct>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ["woocommerce", "shopify", "custom"],
      required: true,
    },
    external_product_id: { type: String, required: true },
    name: { type: String, required: true },
    slug: String,
    product_type: String,
    status: String,
    is_active: { type: Boolean, default: true, index: true },
    sku: String,
    permalink: String,
    images: { type: [Schema.Types.Mixed], default: [] },
    regular_price: Number,
    sale_price: Number,
    price: Number,
    manage_stock: Boolean,
    stock_quantity: { type: Number, default: null },
    stock_status: String,
    categories: { type: [Schema.Types.Mixed], default: [] },
    external_modified_gmt: Date,
    raw_payload: { type: Schema.Types.Mixed, required: true },
    payload_hash: { type: String, required: true },
    sync_generation: { type: String, index: true },
    last_synced_at: { type: Date, required: true, index: true },
    archived_at: Date,
  },
  { timestamps: true },
);

wooCommerceProductSchema.index(
  { connected_store_id: 1, external_product_id: 1 },
  { unique: true },
);
wooCommerceProductSchema.index({
  connected_store_id: 1,
  external_modified_gmt: 1,
});
wooCommerceProductSchema.index({ connected_store_id: 1, is_active: 1 });

const wooCommerceVariationSchema = new Schema<IWooCommerceVariation>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    woocommerce_product_id: {
      type: Schema.Types.ObjectId,
      ref: "WooCommerceProduct",
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: ["woocommerce", "shopify", "custom"],
      required: true,
    },
    external_product_id: { type: String, required: true },
    external_variant_id: String,
    external_item_key: { type: String, required: true },
    sku: { type: String, trim: true },
    global_unique_id: String,
    attributes: { type: [Schema.Types.Mixed], default: [] },
    images: { type: [Schema.Types.Mixed], default: [] },
    regular_price: Number,
    sale_price: Number,
    price: Number,
    manage_stock: Boolean,
    stock_quantity: { type: Number, default: null },
    stock_status: String,
    status: String,
    external_modified_gmt: Date,
    raw_payload: { type: Schema.Types.Mixed, required: true },
    payload_hash: { type: String, required: true },
    sync_generation: { type: String, index: true },
    last_synced_at: { type: Date, required: true, index: true },
    archived_at: Date,
  },
  { timestamps: true },
);

const shopifyProductSchema = new Schema<IShopifyProduct>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    platform: { type: String, enum: ["shopify"], default: "shopify" },
    external_product_id: { type: String, required: true },
    admin_graphql_id: { type: String, required: true },
    name: { type: String, required: true },
    handle: String,
    product_type: String,
    vendor: String,
    status: String,
    is_active: { type: Boolean, default: true, index: true },
    online_store_url: String,
    images: { type: [Schema.Types.Mixed], default: [] },
    price: Number,
    regular_price: Number,
    stock_quantity: { type: Number, default: null },
    variants_count: { type: Number, default: 0 },
    external_updated_at: Date,
    raw_payload: { type: Schema.Types.Mixed, required: true },
    payload_hash: { type: String, required: true },
    sync_generation: { type: String, index: true },
    last_synced_at: { type: Date, required: true, index: true },
    archived_at: Date,
  },
  { timestamps: true },
);

shopifyProductSchema.index(
  { connected_store_id: 1, external_product_id: 1 },
  { unique: true },
);
shopifyProductSchema.index({ connected_store_id: 1, is_active: 1 });
shopifyProductSchema.index({ connected_store_id: 1, external_updated_at: 1 });

const shopifyVariantSchema = new Schema<IShopifyVariant>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    shopify_product_id: {
      type: Schema.Types.ObjectId,
      ref: "ShopifyProduct",
      required: true,
      index: true,
    },
    platform: { type: String, enum: ["shopify"], default: "shopify" },
    external_product_id: { type: String, required: true },
    external_variant_id: { type: String, required: true },
    admin_graphql_id: { type: String, required: true },
    external_item_key: { type: String, required: true },
    title: String,
    sku: String,
    barcode: String,
    selected_options: { type: [Schema.Types.Mixed], default: [] },
    images: { type: [Schema.Types.Mixed], default: [] },
    price: Number,
    compare_at_price: Number,
    inventory_quantity: { type: Number, default: null },
    inventory_item_id: String,
    inventory_tracked: Boolean,
    external_updated_at: Date,
    raw_payload: { type: Schema.Types.Mixed, required: true },
    payload_hash: { type: String, required: true },
    sync_generation: { type: String, index: true },
    last_synced_at: { type: Date, required: true, index: true },
    archived_at: Date,
  },
  { timestamps: true },
);

shopifyVariantSchema.index(
  { connected_store_id: 1, external_variant_id: 1 },
  { unique: true },
);
shopifyVariantSchema.index(
  { connected_store_id: 1, external_item_key: 1 },
  { unique: true },
);
shopifyVariantSchema.index({ connected_store_id: 1, sku: 1 });

wooCommerceVariationSchema.index(
  { connected_store_id: 1, external_item_key: 1 },
  { unique: true },
);
wooCommerceVariationSchema.index({ connected_store_id: 1, sku: 1 });
wooCommerceVariationSchema.index({
  connected_store_id: 1,
  external_modified_gmt: 1,
});

export const WooCommerceProductModel: Model<IWooCommerceProduct> =
  (mongoose.models.WooCommerceProduct as Model<IWooCommerceProduct>) ||
  mongoose.model<IWooCommerceProduct>(
    "WooCommerceProduct",
    wooCommerceProductSchema,
    "woocommerce_products",
  );

export const WooCommerceVariationModel: Model<IWooCommerceVariation> =
  (mongoose.models.WooCommerceVariation as Model<IWooCommerceVariation>) ||
  mongoose.model<IWooCommerceVariation>(
    "WooCommerceVariation",
    wooCommerceVariationSchema,
    "woocommerce_variations",
  );

export const ShopifyProductModel: Model<IShopifyProduct> =
  (mongoose.models.ShopifyProduct as Model<IShopifyProduct>) ||
  mongoose.model<IShopifyProduct>(
    "ShopifyProduct",
    shopifyProductSchema,
    "shopify_products",
  );

export const ShopifyVariantModel: Model<IShopifyVariant> =
  (mongoose.models.ShopifyVariant as Model<IShopifyVariant>) ||
  mongoose.model<IShopifyVariant>(
    "ShopifyVariant",
    shopifyVariantSchema,
    "shopify_variants",
  );
