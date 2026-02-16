import mongoose, { Schema, type Document } from "mongoose";
import type { IVRCall, IVRCallStatus } from "../types/ivr.types";

export interface IVRCallDocument extends Document, Omit<IVRCall, "id"> {
  _id: mongoose.Types.ObjectId;
}

const ivrCallSchema = new Schema<IVRCallDocument>(
  {
    unique_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    order_id: {
      type: String,
      required: true,
      index: true,
    },
    customer_phone: {
      type: String,
      required: true,
    },
    customer_name: {
      type: String,
    },
    call_status: {
      type: String,
      enum: ["initiated", "answered", "no_answer", "failed", "busy", "completed"],
      default: "initiated",
    },
    digit_pressed: {
      type: String,
      default: "",
    },
    order_status_before: {
      type: String,
    },
    order_status_after: {
      type: String,
    },
    call_time: {
      type: Date,
    },
    text_sent: {
      type: String,
      required: true,
    },
    language: {
      type: String,
      enum: ["bn", "en"],
      default: "bn",
    },
    processed: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      transform: function (doc, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        if (ret.__v !== undefined) {
          delete ret.__v;
        }
        return ret;
      },
    },
  }
);

// Index for efficient queries
ivrCallSchema.index({ processed: 1, digit_pressed: 1 });
ivrCallSchema.index({ created_at: -1 });
ivrCallSchema.index({ call_status: 1 });

export const IVRCallModel =
  mongoose.models.IVRCall || mongoose.model<IVRCallDocument>("IVRCall", ivrCallSchema);
