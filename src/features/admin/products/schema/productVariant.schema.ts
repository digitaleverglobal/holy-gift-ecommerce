import mongoose, { type Document, Schema } from "mongoose";

export interface IProductVariant extends Document {
  _id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  SKU: string;
  regular_price: number;
  special_price?: number;
  stock: string;
  image_url?: string[];
  barcode?: string;
  varient_type: "base" | "variant";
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
    stock: {
      type: String,
      required: [true, "Stock is required"],
      default: "0",
    },
    varient_type: {
      type: String,
      enum: {
        values: ["base", "variant"],
        message: "Variant type must be either base or variant",
      },
      default: "base",
    },
    image_url: {
      type: [String],
      default: [],
    },
    barcode: {
      type: String,
      unique: true,
      sparse: true, // Allows multiple null values
      trim: true,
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
productVariantSchema.index({ varient_type: 1 });

// Prevent duplicate model compilation
export const ProductVariantModel =
  mongoose.models.ProductVariant ||
  mongoose.model<IProductVariant>("ProductVariant", productVariantSchema);
