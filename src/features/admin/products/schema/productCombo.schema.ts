import mongoose, { type Document, Schema } from "mongoose";

export interface IProductCombo extends Document {
  _id: mongoose.Types.ObjectId;
  combo_product_id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  variant_id?: mongoose.Types.ObjectId; // Optional: specific variant in combo
  created_at: Date;
  updated_at: Date;
}

const productComboSchema = new Schema<IProductCombo>(
  {
    combo_product_id: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Combo product ID is required"],
    },
    product_id: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "Product ID is required"],
    },
    variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      required: false,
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
productComboSchema.index({ combo_product_id: 1 });
productComboSchema.index({ product_id: 1 });
productComboSchema.index({ variant_id: 1 });
productComboSchema.index(
  { combo_product_id: 1, variant_id: 1 },
  { unique: true, sparse: true }
);
productComboSchema.index({ created_at: -1 });

// Prevent duplicate model compilation
export const ProductComboModel =
  mongoose.models.ProductCombo ||
  mongoose.model<IProductCombo>("ProductCombo", productComboSchema);
