import mongoose, { Schema } from "mongoose";
import { IBlockInfo, ICustomerDoc, ICustomerOffer } from "../types/customerType";
import { OrderModel } from "@/database/models";
import { OrderLimiterSettingsModel } from "../../order-limit/schema/orderLimitSchema";

const BlockInfoSchema = new Schema<IBlockInfo>(
  {
    status: {
      type: String,
      enum: [
        "none",
        "auto_blocked",
        "manually_blocked",
        "permanent",
        "whitelisted",
      ],
      default: "none",
    },
    reason: { type: String },
    ip_address: { type: String },
    device_id: { type: String },
    phone_number: { type: String },
    blocked_at: { type: Date, default: null },
    unblock_at: { type: Date, default: null }, // 🆕 NEW FIELD: When auto-block expires
  },
  { _id: false }
);

// Customer Offer Schema
const CustomerOfferSchema = new Schema<ICustomerOffer>(
  {
    title: { type: String, required: true },
    description: { type: String },
    offer_type: {
      type: String,
      enum: ["percentage", "value"],
      required: true,
    },
    value: { type: Number, required: true },
    validity: { type: Number }, // in hours
    products: {
      type: [Schema.Types.ObjectId],
      ref: "Product",
      required: true,
    },
    offer_image: { type: String }, // Optional offer image URL
    expires_at: { type: Date },
    created_at: { type: Date, default: Date.now },
    source_product_id: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
  },
  { _id: false }
);

const CustomerSchema = new Schema<ICustomerDoc>(
  {
    name: { type: String },
    phone: { type: String, required: true, unique: true },
    alternative_phone: { type: String },
    email: { type: String },
    joined: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ["active", "inactive", "blocked", "blacklisted"],
      default: "active",
    },
    customer_tag: { type: Schema.Types.ObjectId, ref: "CustomerTag" },
    notes: { type: String },
    total_order: { type: Number, default: 0 },
    total_completed_order: { type: Number, default: 0 },
    address: { type: String },
    district: { type: String },

    block_info: { type: BlockInfoSchema, default: () => ({}) },
    offers: { type: [CustomerOfferSchema], default: [] },
  },
  { timestamps: true }
);

CustomerSchema.methods.getLastOrder = async function () {
  return await OrderModel.findOne({ customer: this._id })
    .sort({ createdAt: -1 })
    .lean(); // return a plain JS object for performance
};

CustomerSchema.methods.evaluateBlockStatus = async function (options: {
  device_id?: string;
  ip_address?: string;
  phone_number?: string;
}) {
  console.log("🔍 evaluateBlockStatus METHOD CALLED for customer:", this.phone);
  console.log("🔍 Options received:", options);
  const { device_id, ip_address, phone_number } = options;
  const settings = await OrderLimiterSettingsModel.findOne();

  if (!settings || !settings.enable_order_limiter) return false;
  // 🟢 Skip if customer is whitelisted
  if (this.block_info?.status === "whitelisted") {
    return false;
  }

  // 🟢 Skip if customer is permanently blocked (admin decision prevails)
  if (this.block_info?.status === "permanent") {
    return true; // Already blocked
  }

  const timeLimit = settings.time_limit_minutes * 60 * 1000;

  // 🆕 Determine the "since" date - use unblock_at if available, otherwise use time-based window
  let since: Date;
  if (this.block_info?.unblock_at && new Date() < this.block_info.unblock_at) {
    // Customer is still in unblock period, check orders only after unblock_at
    since = this.block_info.unblock_at;
  } else if (
    this.block_info?.unblock_at &&
    new Date() >= this.block_info.unblock_at
  ) {
    // Unblock period has passed, reset to normal time-based checking
    since = new Date(Date.now() - timeLimit);
    // Clear the unblock_at since period has expired
    this.block_info.unblock_at = null;
    if (this.block_info.status === "auto_blocked") {
      this.block_info.status = "none";
      this.status = "active";
    }
    await this.save();
  } else {
    // No unblock period set, use normal time-based checking
    since = new Date(Date.now() - timeLimit);
  }

  // Build query conditions
  const conditions: Record<string, any>[] = [];

  if (settings.check_by_ip_address && ip_address) {
    conditions.push({ user_ip: ip_address });
  }

  if (settings.check_by_device_id && device_id) {
    conditions.push({ device_id });
  }

  if (settings.check_by_phone_number && phone_number) {
    conditions.push({ phone: phone_number });
  }

  if (conditions.length === 0) return false;

  const query: Record<string, any> = {
    createdAt: { $gte: since }, // 🆕 Now uses dynamic "since" date
    $or: conditions,
  };

  const recentOrders = await OrderModel.countDocuments(query);
  if (recentOrders >= settings.maximum_orders) {
    // Calculate unblock time (10 hours from now)
    const unblockAt = new Date(Date.now() + 10 * 60 * 60 * 1000);

    this.block_info = {
      status: "auto_blocked",
      reason: `Exceeded ${settings.maximum_orders} order(s) within ${settings.time_limit_minutes} minute(s)`,
      ip_address,
      device_id,
      phone_number,
      blocked_at: new Date(),
      unblock_at: unblockAt, // 🆕 Set when customer will be auto-unblocked
    };
    this.status = "blocked";
    await this.save();
    return true;
  }

  return false;
};

export const CustomerModel =
  mongoose.models.Customer ||
  mongoose.model<ICustomerDoc>("Customer", CustomerSchema);
