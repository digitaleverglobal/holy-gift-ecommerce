import mongoose, { Schema } from "mongoose";
import { IOrderLimiterSettings } from "../types/orderLimitTypes";

const orderLimiterSettingsSchema = new Schema<IOrderLimiterSettings>(
  {
    enable_order_limiter: {
      type: Boolean,
      default: false,
    },
    time_limit_minutes: {
      type: Number,
      required: [true, "Time limit is required"],
      min: [1, "Time limit must be at least 1 minute"],
      default: 60,
    },
    maximum_orders: {
      type: Number,
      required: [true, "Maximum orders value is required"],
      min: [1, "Maximum orders must be at least 1"],
      default: 1,
    },
    check_by_device_id: {
      type: Boolean,
      default: true,
    },
    check_by_ip_address: {
      type: Boolean,
      default: false,
    },
    check_by_phone_number: {
      type: Boolean,
      default: false,
    },
    enable_success_rate_blocking: {
      type: Boolean,
      default: false,
    },
    minimum_success_rate: {
      type: Number,
      min: [0, "Minimum success rate cannot be less than 0"],
      max: [100, "Minimum success rate cannot exceed 100"],
      default: 50,
    },
    success_rate_failure_message: {
      type: String,
      trim: true,
      maxlength: [500, "Failure message cannot exceed 500 characters"],
      default:
        "Your order cannot be processed due to security concerns. Please contact customer support.",
    },
    custom_message: {
      type: String,
      trim: true,
      maxlength: [500, "Custom message cannot exceed 500 characters"],
      default:
        "You are allowed to place maximum {max_orders} order(s) within {block_time} hours. Please try again later.",
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true },
  }
);

// Index for faster querying
orderLimiterSettingsSchema.index({ enable_order_limiter: 1 });
orderLimiterSettingsSchema.index({ created_at: -1 });

export const OrderLimiterSettingsModel =
  mongoose.models.OrderLimiterSettings ||
  mongoose.model<IOrderLimiterSettings>(
    "OrderLimiterSettings",
    orderLimiterSettingsSchema
  );
