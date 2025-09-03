import mongoose, { Schema } from "mongoose";
import { IActivityLog } from "../types/activityLog.types";

// Mongoose Schema for ActivityLog
const activityLogSchema = new Schema<IActivityLog>(
  {
    user_id: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
      required: true,
      index: true,
      // Note: The user who performed the action (can be buyer, seller, or admin)
    },
    role: {
      type: String,
      required: true,
      //   enum: ["buyer", "seller", "admin"],
    },
    action_type: {
      type: String,
      required: true,
      enum: [
        "create",
        "update",
        "delete",
        "login",
        "purchase",
        "view",
        "other",
      ],
    },
    entity_type: {
      type: String,
      required: true,
      enum: [
        "Product",
        "Order",
        "Transaction",
        "User",
        "Other",
        "template-selection",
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

// Update updated_at on save
activityLogSchema.pre("save", function (next) {
  this.updated_at = new Date();
  next();
});

// Safe model export (Next.js hot-reload fix)
export const ActivityLogModel =
  mongoose.models.ActivityLog ||
  mongoose.model<IActivityLog>("ActivityLog", activityLogSchema);
