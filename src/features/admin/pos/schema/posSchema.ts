import mongoose, { Schema, Document, Model } from "mongoose";
import { IPOSSession } from "../types/pos.types";

const POSSessionSchema = new Schema<IPOSSession>(
  {
    opened_by: { type: Schema.Types.ObjectId, ref: "Admins", required: true },
    closed_by: { type: Schema.Types.ObjectId, ref: "Admins" },

    opening_cash: { type: Number, required: true, min: 0 },
    closing_cash: { type: Number, min: 0 },
    expected_closing_cash: { type: Number, min: 0 },

    start_time: { type: Date, default: Date.now },
    end_time: { type: Date },

    status: { type: String, enum: ["open", "closed"], default: "open" },
    notes: { type: String },
  },
  { timestamps: true }
);

// Index
POSSessionSchema.index({ start_time: -1 });

export const POSSessionModel: Model<IPOSSession> =
  mongoose.models.POSSession ||
  mongoose.model<IPOSSession>("POSSession", POSSessionSchema);
