import mongoose, { Schema, Document, Model } from "mongoose";
import { ICancelReason } from "../types/cancelReasonTypes";

const CancelReasonSchema = new Schema<ICancelReason>(
  {
    name: { type: String, required: true, unique: true, maxlength: 100 },
    description: { type: String, maxlength: 500 },
    is_active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const CancelReasonModel: Model<ICancelReason> =
  mongoose.models.CancelReason ||
  mongoose.model<ICancelReason>("CancelReason", CancelReasonSchema);
