import mongoose, { type Document, Schema } from "mongoose";

export interface IProductCombo extends Document {
  _id: mongoose.Types.ObjectId;
  combo_product_id: mongoose.Types.ObjectId;
  product_id: mongoose.Types.ObjectId;
  quantity: number;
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
    quantity: {
      type: Number,
      required: [true, "Quantity is required"],
      min: [1, "Quantity must be at least 1"],
      default: 1,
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
productComboSchema.index(
  { combo_product_id: 1, product_id: 1 },
  { unique: true }
);
productComboSchema.index({ created_at: -1 });

// Prevent duplicate model compilation
export const ProductComboModel =
  mongoose.models.ProductCombo ||
  mongoose.model<IProductCombo>("ProductCombo", productComboSchema);
