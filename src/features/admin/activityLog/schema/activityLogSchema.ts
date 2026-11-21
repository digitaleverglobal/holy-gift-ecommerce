import mongoose, { Schema } from "mongoose";
import { IActivityLog } from "../types/activityLog.types";

// Mongoose Schema for ActivityLog
const activityLogSchema = new Schema<IActivityLog>(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
      index: true,
    },
    role: {
      type: String,
      required: true,
    },
    action_type: {
      type: String,
      required: true,
      enum: [
        "create",
        "update",
        "delete",
        "login",
        "logout",
        "purchase",
        "view",
        "print",
        "other",
        // 🆕 NEW: Complaint system action types
        "assign",
        "resolve",
        "close",
        "escalate",
        "communicate",
        "fcr-resolve",
        "convert-to-complaint",
      ],
    },
    entity_type: {
      type: String,
      required: true,
      enum: [
        "Product",
        "Order",
        "order",
        "Transaction",
        "Customer",
        "FollowUp",
        "User",
        "Other",
        "ProductVariant",
        "template-selection",
        "support-ticket",
        "stock-adjustment",
        "pos-order",
        "ip-mobile-blocked",
        // 🆕 NEW: Complaint system entity types
        "complaint",
        "fcr-ticket",
        "complaint-team",
        "sla-config",
        "escalation-chain",
        // Entity types already logged by existing code paths — previously
        // missing here, which made those log writes fail validation silently.
        "OrderPayment",
        "OrderNote",
        "OrderItem",
        "Coupon",
        "ConnectedStore",
        "pre_order",
        "purchase",
        "pos-session",
        "pos-return",
        "employee_request",
        // Payment gateway settings (status/charge option changes)
        "PaymentGateway",
      ],
    },
    entity_id: {
      type: String,
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    ip_address: {
      type: String,
      required: true,
    },
    user_agent: {
      type: String,
      required: true,
    },
    device_info: {
      type: {
        type: String,
        required: true,
        enum: ["mobile", "desktop", "tablet", "other", "unknown"],
      },
      brand: { type: String },
      model: { type: String },
    },
    location_info: {
      city: { type: String },
      country: { type: String },
    },
    status: {
      type: String,
      required: true,
      enum: ["success", "failed", "pending"],
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  }
);

// Safe model export (Next.js hot-reload fix)
export const ActivityLogModel =
  mongoose.models.ActivityLog ||
  mongoose.model<IActivityLog>("ActivityLog", activityLogSchema);
