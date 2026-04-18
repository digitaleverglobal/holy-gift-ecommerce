import mongoose, { Schema } from "mongoose";
import { IPurchase } from "../types/purchaseType";

// Define Mongoose Schema
const purchaseSchema = new Schema<IPurchase>(
  {
    supplier_id: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },
    purchase_date: { type: Date, required: true },
    invoice_no: { type: String, required: true, unique: true },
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
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true }, // ✅ include virtuals when converting to JSON
    toObject: { virtuals: true },
  }
);

purchaseSchema.virtual("items", {
  ref: "PurchaseItem",
  localField: "_id",
  foreignField: "purchase_id",
});

export const PurchaseModel =
  mongoose.models.Purchase ||
  mongoose.model<IPurchase>("Purchase", purchaseSchema);
