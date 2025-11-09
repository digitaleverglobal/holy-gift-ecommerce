import mongoose, { type Document, Schema } from "mongoose";

export interface IProductVariant extends Document {
  _id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: number;
  image_url?: string[];
  barcode?: string;
  unit_price: number;
  product_unit: string;
  shipping_weight?: number;
  variant_type: "base" | "variant";
  is_campaigned_product: boolean;
  created_at: Date;
  updated_at: Date;
}

const productVariantSchema = new Schema<IProductVariant>(
  {
    product_id: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product ID is required"],
    },
    SKU: {
      type: String,
      required: [true, "SKU is required"],
      trim: true,
      uppercase: true,
    },
    regular_price: {
      type: Number,
      required: [true, "Regular price is required"],
      min: [0, "Regular price must be at least 0"],
    },
    special_price: {
      type: Number,
      min: [0, "Special price must be at least 0"],
      validate: {
        validator: function (value: number) {
          if (value && this.regular_price) {
            return value < this.regular_price;
          }
          return true;
        },
        message: "Special price must be less than regular price",
      },
    },
    stock: {
      type: Number,
      required: [true, "Stock is required"],
      default: 0,
    },
    variant_type: {
      type: String,
      enum: {
        values: ["base", "variant"],
        message: "Variant type must be either base or variant",
      },
    },
    image_url: {
      type: [String],
      default: [],
    },
    barcode: {
      type: String,
      trim: true,
    },
    unit_price: {
      type: Number,
      required: [true, "Unit price is required"],
      min: [0, "Unit price must be at least 0"],
      default: 0,
    },
    product_unit: {
      type: String,
      required: [true, "Product unit is required"],
      default: "piece",
    },
    shipping_weight: {
      type: Number,
      min: [0, "Shipping weight must be at least 0"],
    },
    is_campaigned_product: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      virtuals: true,
    },
  }
);

// Indexes
productVariantSchema.index({ product_id: 1 });
productVariantSchema.index({ SKU: 1 }, { unique: true });
productVariantSchema.index({ barcode: 1 }, { unique: true, sparse: true });
productVariantSchema.index({ created_at: -1 });
productVariantSchema.index({ stock: 1 });
productVariantSchema.index({ variant_type: 1 });
productVariantSchema.index({ unit_price: 1 });
productVariantSchema.index({ product_unit: 1 });
productVariantSchema.index({ is_campaigned_product: 1 });

// Prevent duplicate model compilation
export const ProductVariantModel =
  mongoose.models.ProductVariant ||
  mongoose.model<IProductVariant>("ProductVariant", productVariantSchema);
