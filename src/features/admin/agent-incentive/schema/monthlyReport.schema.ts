import mongoose, { Schema } from "mongoose";
import { IMonthlyIncentiveReport } from "../types/agent.types";

const monthlyIncentiveReportSchema = new Schema<IMonthlyIncentiveReport>(
  {
    admin_id: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: [true, "Admin ID is required"],
      index: true,
    },
    month: {
      type: Number,
      required: [true, "Month is required"],
      min: [1, "Month must be between 1 and 12"],
      max: [12, "Month must be between 1 and 12"],
    },
    year: {
      type: Number,
      required: [true, "Year is required"],
      min: [2020, "Year must be 2020 or later"],
    },
    cs_days_worked: {
      type: Number,
      default: 0,
      min: [0, "CS days worked cannot be negative"],
    },
    ts_days_worked: {
      type: Number,
      default: 0,
      min: [0, "TS days worked cannot be negative"],
    },
    cs_metrics: {
      total_sales: { type: Number, default: 0 },
      total_revenue: { type: Number, default: 0 },
      total_returns: { type: Number, default: 0 },
      return_percentage: { type: Number, default: 0 },
      eligible_sales: { type: Number, default: 0 },
      shipping_deduction: { type: Number, default: 0 },
      incentive_amount: { type: Number, default: 0 },
      penalty_amount: { type: Number, default: 0 },
      net_incentive: { type: Number, default: 0 },
      breakdown: { type: Schema.Types.Mixed, default: [] },
      // Keep old fields for backward compatibility
      confirmed_orders: { type: Number, default: 0 },
      cross_sell_count: { type: Number, default: 0 },
      cross_sell_amount: { type: Number, default: 0 },
      return_count: { type: Number, default: 0 },
      incentive_earned: { type: Number, default: 0 },
      penalty_deducted: { type: Number, default: 0 },
      net_cs_incentive: { type: Number, default: 0 },
    },
    ts_metrics: {
      total_sales: { type: Number, default: 0 },
      total_revenue: { type: Number, default: 0 },
      total_returns: { type: Number, default: 0 },
      return_percentage: { type: Number, default: 0 },
      basic_salary: { type: Number, default: 0 },
      incentive_amount: { type: Number, default: 0 },
      shipping_deduction: { type: Number, default: 0 },
      penalty_amount: { type: Number, default: 0 },
      total_salary_with_incentive: { type: Number, default: 0 },
      breakdown: { type: Schema.Types.Mixed, default: [] },
      // Keep old fields for backward compatibility
      confirmed_orders: { type: Number, default: 0 },
      upsell_count: { type: Number, default: 0 },
      upsell_amount: { type: Number, default: 0 },
      return_count: { type: Number, default: 0 },
      incentive_earned: { type: Number, default: 0 },
      penalty_deducted: { type: Number, default: 0 },
      net_ts_incentive: { type: Number, default: 0 },
    },
    basic_salary: {
      type: Number,
      default: 0,
      min: [0, "Basic salary cannot be negative"],
    },
    total_incentive: {
      type: Number,
      default: 0,
    },
    total_penalty: {
      type: Number,
      default: 0,
      min: [0, "Total penalty cannot be negative"],
    },
    total_shipping_deduction: {
      type: Number,
      default: 0,
      min: [0, "Total shipping deduction cannot be negative"],
    },
    net_payable: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: {
        values: ["draft", "finalized", "paid"],
        message: "Status must be draft, finalized, or paid",
      },
      default: "draft",
    },
    finalized_at: {
      type: Date,
      default: null,
    },
    finalized_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      default: null,
    },
    paid_at: {
      type: Date,
      default: null,
    },
    paid_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete (ret as any).__v;
        return ret;
      },
    },
  },
);

// Unique constraint: one report per agent per month
monthlyIncentiveReportSchema.index(
  { admin_id: 1, month: 1, year: 1 },
  { unique: true },
);

// Additional indexes for filtering
monthlyIncentiveReportSchema.index({ status: 1 });
monthlyIncentiveReportSchema.index({ createdAt: -1 });

// Static method to find or create draft report
monthlyIncentiveReportSchema.statics.findOrCreateDraft = async function (
  admin_id: mongoose.Types.ObjectId,
  month: number,
  year: number,
) {
  let report = await this.findOne({ admin_id, month, year });

  if (!report) {
    report = await this.create({
      admin_id,
      month,
      year,
      status: "draft",
    });
  }

  return report;
};

// Prevent duplicate model compilation
export const MonthlyIncentiveReportModel =
  mongoose.models.MonthlyIncentiveReport ||
  mongoose.model<IMonthlyIncentiveReport>(
    "MonthlyIncentiveReport",
    monthlyIncentiveReportSchema,
  );
