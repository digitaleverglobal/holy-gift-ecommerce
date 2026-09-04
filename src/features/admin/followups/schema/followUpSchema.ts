import { Schema, model, models, Types } from "mongoose";

export interface IFollowUp {
  _id: string;
  customer_id: Types.ObjectId;
  phone: string;
  schedule_date: Date;
  delivered_at?: Date;
  notes?: { text: string; added_by: Types.ObjectId; added_at: Date }[];
  customer_notes?: { text: string; added_by: Types.ObjectId; added_at: Date }[];
  status: "negative" | "listed" | "done";
  tag?: Types.ObjectId;
  order_items?: Types.ObjectId[];
  sms_status?: "sent" | "pending" | "failed";
  sms_sent_at?: Date;
  assigned_to?: Types.ObjectId;
  assigned_at?: Date;
  created_at: Date;
  updated_at: Date;

  // ═══════════════════════════════════════════════════════════════
  // 🆕 NEW: Skip Follow-up Feature
  // ═══════════════════════════════════════════════════════════════
  skip_followup?: boolean;
  skip_reason?: string;
  skip_date?: Date;
  skip_created_by?: Types.ObjectId; // Admin who skipped

  // ═══════════════════════════════════════════════════════════════
  // 🆕 NEW: Birthday Follow-up Tracking
  // ═══════════════════════════════════════════════════════════════
  is_birthday_followup?: boolean;
  birthday_alert_sent?: boolean;
  birthday_alert_date?: Date;
  birthday_for_year?: number;

  // ═══════════════════════════════════════════════════════════════
  // 🆕 NEW: Order Reference
  // ═══════════════════════════════════════════════════════════════
  order_id?: Types.ObjectId; // Link to original order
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
      enum: ["negative", "done", "listed"],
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

    // ═══════════════════════════════════════════════════════════════
    // 🆕 NEW: Skip Follow-up Feature
    // ═══════════════════════════════════════════════════════════════
    skip_followup: {
      type: Boolean,
      default: false,
      index: true,
    },
    skip_reason: {
      type: String,
    },
    skip_date: {
      type: Date,
    },
    skip_created_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
    },

    // ═══════════════════════════════════════════════════════════════
    // 🆕 NEW: Birthday Follow-up Tracking
    // ═══════════════════════════════════════════════════════════════
    is_birthday_followup: {
      type: Boolean,
      default: false,
      index: true,
    },
    birthday_alert_sent: {
      type: Boolean,
      default: false,
    },
    birthday_alert_date: {
      type: Date,
    },
    // Identifies the birthday occurrence, independently of when the reminder runs.
    birthday_for_year: {
      type: Number,
    },

    // ═══════════════════════════════════════════════════════════════
    // 🆕 NEW: Order Reference
    // ═══════════════════════════════════════════════════════════════
    order_id: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

// ═══════════════════════════════════════════════════════════════
// 🆕 NEW: Indexes for Performance Optimization
// ═══════════════════════════════════════════════════════════════

// Birthday query optimization
FollowUpSchema.index({ schedule_date: 1, is_birthday_followup: 1 });

// Skip filter optimization
FollowUpSchema.index({ skip_followup: 1, schedule_date: 1 });

// Customer-based queries
FollowUpSchema.index({ customer_id: 1, skip_followup: 1 });

// Assignment filtering
FollowUpSchema.index({ assigned_to: 1, status: 1, skip_followup: 1 });

// Order-based queries
FollowUpSchema.index({ order_id: 1 });

export const FollowUpModel =
  models.FollowUp || model<IFollowUp>("FollowUp", FollowUpSchema);
