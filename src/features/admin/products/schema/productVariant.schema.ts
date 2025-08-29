import mongoose, { type Document, Schema } from "mongoose";

export interface IProductVariant extends Document {
  _id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  SKU: string;
  regular_price: number;
  special_price?: number;
  unit_price: number;
  stock: number;
  variant_type: "base" | "variant";
  variant_wise_image: string[];
  product_unit: string;
  barcode?: number;
  shipping_weight?: number;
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
      unique: true,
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
    unit_price: {
      type: Number,
      required: [true, "Unit price is required"],
      min: [0, "Unit price must be at least 0"],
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
      default: "base",
    },
    variant_wise_image: {
      type: [String],
      default: [],
      validate: {
        validator: function (images: string[]) {
          return images.length <= 10; // Maximum 10 images per variant
        },
        message: "Maximum 10 images allowed per variant",
      },
    },
    product_unit: {
      type: String,
      required: [true, "Product unit is required"],
      enum: {
        values: [
          "kg",
          "gram",
          "liter",
          "ml",
          "piece",
          "box",
          "pack",
          "meter",
          "cm",
        ],
        message:
          "Product unit must be one of: kg, gram, liter, ml, piece, box, pack, meter, cm",
      },
      default: "piece",
    },
    barcode: {
      type: Number,
      unique: true,
      sparse: true, // Allows multiple null values
      validate: {
        validator: function (value: number) {
          return !value || (value >= 1000000000000 && value <= 9999999999999); // 13-digit barcode
        },
        message: "Barcode must be a 13-digit number",
      },
    },
    shipping_weight: {
      type: Number,
      min: [0, "Shipping weight must be at least 0"],
      validate: {
        validator: function (value: number) {
          return !value || value <= 50000; // Maximum 50kg
        },
        message: "Shipping weight cannot exceed 50kg",
      },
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
productVariantSchema.index({ SKU: 1 });
productVariantSchema.index({ barcode: 1 });
productVariantSchema.index({ created_at: -1 });
productVariantSchema.index({ stock: 1 });
productVariantSchema.index({ variant_type: 1 });
productVariantSchema.index({ product_unit: 1 });

// Prevent duplicate model compilation
export const ProductVariantModel =
  mongoose.models.ProductVariant ||
  mongoose.model<IProductVariant>("ProductVariant", productVariantSchema);
