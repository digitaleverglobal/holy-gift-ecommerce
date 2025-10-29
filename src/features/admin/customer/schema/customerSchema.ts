import mongoose, { Schema } from "mongoose";
import { IBlockInfo, ICustomerDoc } from "../types/customerType";
import { OrderModel } from "@/database/models";
import { OrderLimiterSettingsModel } from "../../order-limit/schema/orderLimitSchema";

const BlockInfoSchema = new Schema<IBlockInfo>(
  {
    status: {
      type: String,
      enum: ["none", "auto_blocked", "manually_blocked", "permanent", "whitelisted"],
      default: "none",
    },
    reason: { type: String },
    ip_address: { type: String },
    device_id: { type: String },
    phone_number: { type: String },
    blocked_at: { type: Date, default: null },
  },
  { _id: false },
);

const CustomerSchema = new Schema<ICustomerDoc>(
  {
    name: { type: String, required: true },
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
  const { device_id, ip_address, phone_number } = options;
  const settings = await OrderLimiterSettingsModel.findOne() 

  if (!settings || !settings.enable_order_limiter) return false;

  const timeLimit = settings.time_limit_minutes * 60 * 1000;
  const since = new Date(Date.now() - timeLimit);

  // Build the dynamic "OR" query for combinations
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

  // If no check type is enabled or data missing, skip
  if (conditions.length === 0) return false;

  // Combine checks: any of the conditions can trigger blocking
  const query: Record<string, any> = {
    createdAt: { $gte: since },
    $or: conditions,
  };

  const recentOrders = await OrderModel.countDocuments(query);

  if (recentOrders >= settings.maximum_orders) {
    this.block_info = {
      status: "auto_blocked",
      reason: `Exceeded ${settings.maximum_orders} order(s) within ${settings.time_limit_minutes} minute(s)`,
      ip_address,
      device_id,
      phone_number,
      blocked_at: new Date(),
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


