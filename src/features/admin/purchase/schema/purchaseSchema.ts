import mongoose, { Schema } from "mongoose";
import { IPurchase } from "../types/purchaseType";

// Define Mongoose Schema
const purchaseSchema = new Schema<IPurchase>(
  {
    product_variant_id: {
      type: Schema.Types.ObjectId,
      ref: "ProductVariant",
      required: true,
    },
    supplier_id: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },
    purchase_date: { type: Date, required: true },
    invoice_no: { type: Number, required: true },
    product_total: { type: Number, required: true },
    discount_amount: { type: Number, default: 0 },
    supplier_payable_amount: { type: Number, required: true },
    supplier_paid_amount: { type: Number, default: 0 },
    supplier_due_now: { type: Number, required: true },
    supplier_total_due: { type: Number, required: true },
    other_cost: { type: Number, default: 0 },
    grand_total: { type: Number, required: true },
    purchase_note: { type: String },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

export const PurchaseModel =
  mongoose.models.Purchase ||
  mongoose.model<IPurchase>("Purchase", purchaseSchema);
