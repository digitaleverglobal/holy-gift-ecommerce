import { Schema, model, models, Types } from "mongoose";

export interface IFollowUp {
  _id: string;
  customer_id: Types.ObjectId;
  phone: string;
  schedule_date: Date;
  delivered_at?: Date;
  notes?: { text: string; added_by: Types.ObjectId; added_at: Date }[];
  customer_notes?: { text: string; added_by: Types.ObjectId; added_at: Date }[];
  status: "pending" | "completed" | "cancelled" | "listed";
  tag?: Types.ObjectId;
  order_items?: Types.ObjectId[];
  sms_status?: "sent" | "pending" | "failed";
  sms_sent_at?: Date;
  assigned_to?: Types.ObjectId;
  assigned_at?: Date;
  created_at: Date;
  updated_at: Date;
}

const FollowUpSchema = new Schema<IFollowUp>(
  {
    customer_id: {
      type: Schema.Types.ObjectId,
      required: true,
      ref: "Customer",
    },
    phone: {
      type: String,
      required: true,
    },
    schedule_date: {
      type: Date,
      required: true,
    },
    delivered_at: {
      type: Date,
    },
    notes: [
      {
        text: { type: String },
        // who added the internal note (usually an admin)
        added_by: { type: Schema.Types.ObjectId, ref: "Admins" },
        added_at: { type: Date, default: Date.now },
      },
    ],
    customer_notes: [
      {
        text: { type: String },
        // who added the customer-facing note (admin)
        added_by: { type: Schema.Types.ObjectId, ref: "Admins" },
        added_at: { type: Date, default: Date.now },
      },
    ],
    status: {
      type: String,
      enum: ["pending", "completed", "cancelled", "listed"],
      default: "listed",
    },
    tag: {
      type: Schema.Types.ObjectId,
      ref: "CustomerTag",
    },
    order_items: [
      {
        type: Schema.Types.ObjectId,
        ref: "OrderItem",
      },
    ],
    sms_status: {
      type: String,
      enum: ["sent", "pending", "failed"],
      default: "pending",
    },
    sms_sent_at: {
      type: Date,
    },
    assigned_to: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
    },
    assigned_at: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

export const FollowUpModel =
  models.FollowUp || model<IFollowUp>("FollowUp", FollowUpSchema);
