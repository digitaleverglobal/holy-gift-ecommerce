import mongoose, { Schema } from "mongoose";
import { IPurchaseItem } from "../types/purchaseType";

const purchaseItemSchema = new Schema<IPurchaseItem>(
  {
    purchase_id: {
      type: Schema.Types.ObjectId,
      ref: "Purchase",
      required: true,
    },
    product_variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      required: true,
    },
    unit_cost: { type: Number, required: true },
    purchase_unit: { type: Number, required: true },
    subtotal: { type: Number, required: true },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

export const PurchaseItemModel =
  mongoose.models.PurchaseItem ||
  mongoose.model<IPurchaseItem>("PurchaseItem", purchaseItemSchema);
