import mongoose, { Schema } from "mongoose";
import { IPaymentHistory } from "../types/paymentHistoryTypes";

// ✅ Mongoose Schema
const paymentHistorySchema = new Schema<IPaymentHistory>(
  {
    supplier_id: {
      type: Schema.Types.ObjectId,
      ref: "Supplier",
      required: true,
    },
    payment_date: { type: Date, required: true },
    amount: { type: Number, required: true },
    payment_note: { type: String },
  },
  { timestamps: { createdAt: "created_at", updatedAt: "updated_at" } }
);

// ✅ Safe model export (Next.js hot-reload fix)
export const PaymentHistoryModel =
  mongoose.models.PaymentHistory ||
  mongoose.model<IPaymentHistory>("PaymentHistory", paymentHistorySchema);
