import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface IWooCommerceProductMapping extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  woocommerce_variation_id: mongoose.Types.ObjectId;
  product_id?: mongoose.Types.ObjectId;
  product_variant_id?: mongoose.Types.ObjectId;
  mapping_status: "mapped" | "unmapped" | "conflict" | "ignored" | "archived";
  mapping_source?: "manual" | "sku" | "barcode" | "metadata";
  external_sku?: string;
  last_synced_at?: Date;
  mapped_by?: mongoose.Types.ObjectId;
}

export interface IShopifyProductMapping extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  shopify_variant_id: mongoose.Types.ObjectId;
  product_id?: mongoose.Types.ObjectId;
  product_variant_id?: mongoose.Types.ObjectId;
  mapping_status: "mapped" | "unmapped" | "conflict" | "ignored" | "archived";
  mapping_source?: "manual" | "sku" | "barcode" | "metadata";
  external_sku?: string;
  last_synced_at?: Date;
  mapped_by?: mongoose.Types.ObjectId;
}

const wooCommerceProductMappingSchema = new Schema<IWooCommerceProductMapping>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    woocommerce_variation_id: {
      type: Schema.Types.ObjectId,
      ref: "WooCommerceVariation",
      required: true,
    },
    product_id: { type: Schema.Types.ObjectId, ref: "Product" },
    product_variant_id: { type: Schema.Types.ObjectId, ref: "ProductVariant" },
    mapping_status: {
      type: String,
      enum: ["mapped", "unmapped", "conflict", "ignored", "archived"],
      default: "unmapped",
    },
    mapping_source: {
      type: String,
      enum: ["manual", "sku", "barcode", "metadata"],
    },
    external_sku: String,
    last_synced_at: Date,
    mapped_by: { type: Schema.Types.ObjectId, ref: "Admins" },
  },
  { timestamps: true },
);

const shopifyProductMappingSchema = new Schema<IShopifyProductMapping>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    shopify_variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ShopifyVariant",
      required: true,
    },
    product_id: { type: Schema.Types.ObjectId, ref: "Product" },
    product_variant_id: { type: Schema.Types.ObjectId, ref: "ProductVariant" },
    mapping_status: {
      type: String,
      enum: ["mapped", "unmapped", "conflict", "ignored", "archived"],
      default: "unmapped",
    },
    mapping_source: {
      type: String,
      enum: ["manual", "sku", "barcode", "metadata"],
    },
    external_sku: String,
    last_synced_at: Date,
    mapped_by: { type: Schema.Types.ObjectId, ref: "Admins" },
  },
  { timestamps: true },
);

shopifyProductMappingSchema.index(
  { connected_store_id: 1, shopify_variant_id: 1 },
  { unique: true },
);
shopifyProductMappingSchema.index({ connected_store_id: 1, mapping_status: 1 });

wooCommerceProductMappingSchema.index(
  { connected_store_id: 1, woocommerce_variation_id: 1 },
  { unique: true },
);
wooCommerceProductMappingSchema.index({ connected_store_id: 1, mapping_status: 1 });

export const WooCommerceProductMappingModel: Model<IWooCommerceProductMapping> =
  (mongoose.models.WooCommerceProductMapping as Model<IWooCommerceProductMapping>) ||
  mongoose.model<IWooCommerceProductMapping>(
    "WooCommerceProductMapping",
    wooCommerceProductMappingSchema,
    "woocommerce_product_mappings",
  );

export const ShopifyProductMappingModel: Model<IShopifyProductMapping> =
  (mongoose.models.ShopifyProductMapping as Model<IShopifyProductMapping>) ||
  mongoose.model<IShopifyProductMapping>(
    "ShopifyProductMapping",
    shopifyProductMappingSchema,
    "shopify_product_mappings",
  );
