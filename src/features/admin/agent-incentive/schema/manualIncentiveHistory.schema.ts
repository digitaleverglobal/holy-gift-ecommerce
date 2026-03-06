import mongoose, { Schema } from "mongoose";

// Single config entry within a manual incentive report
export interface IManualIncentiveEntry {
  date_from: Date;
  date_to: Date;
  config_id: mongoose.Types.ObjectId;
  config_snapshot: {
    config_name: string;
    agent_type: "CS" | "TS";
    monthly_target: {
      confirmed_orders: number;
      sales_amount: number;
    };
    incentive: {
      type: "percentage" | "flat";
      value: number;
    };
    return_limit: {
      max_percentage: number;
      penalty_per_parcel: number;
    };
    shipping_deduction_per_order: number;
  };
  manual_data: {
    total_orders: number;
    total_sales_amount: number;
    return_count: number;
  };
  calculated_result: {
    return_percentage: number;
    incentive_earned: number;
    penalty_deducted: number;
    shipping_deduction: number;
    net_incentive: number;
    breakdown: Array<{
      step: number;
      description: string;
      calculation?: string;
      result: string | number;
    }>;
  };
}

export interface IManualIncentiveHistory {
  _id: mongoose.Types.ObjectId;
  admin_id: mongoose.Types.ObjectId;
  created_by: mongoose.Types.ObjectId;
  date_from: Date;
  date_to: Date;
  basic_salary: number;
  entries: IManualIncentiveEntry[];
  summary: {
    total_incentive_earned: number;
    total_penalty: number;
    total_shipping_deduction: number;
    total_net_incentive: number;
    gross_pay: number;
  };
  note?: string;
  createdAt: Date;
  updatedAt: Date;
}

const entrySchema = new Schema(
  {
    date_from: { type: Date, required: true },
    date_to: { type: Date, required: true },
    config_id: {
      type: Schema.Types.ObjectId,
      ref: "AgentConfig",
      required: true,
    },
    config_snapshot: {
      config_name: { type: String, required: true },
      agent_type: {
        type: String,
        enum: ["CS", "TS"],
        required: true,
      },
      monthly_target: {
        confirmed_orders: { type: Number, default: 0 },
        sales_amount: { type: Number, default: 0 },
      },
      incentive: {
        type: {
          type: String,
          enum: ["percentage", "flat"],
          required: true,
        },
        value: { type: Number, required: true },
      },
      return_limit: {
        max_percentage: { type: Number, default: 10 },
        penalty_per_parcel: { type: Number, default: 0 },
      },
      shipping_deduction_per_order: { type: Number, default: 0 },
    },
    manual_data: {
      total_orders: {
        type: Number,
        required: true,
        min: [0, "Total orders cannot be negative"],
      },
      total_sales_amount: {
        type: Number,
        required: true,
        min: [0, "Total sales amount cannot be negative"],
      },
      return_count: {
        type: Number,
        default: 0,
        min: [0, "Return count cannot be negative"],
      },
    },
    calculated_result: {
      return_percentage: { type: Number, default: 0 },
      incentive_earned: { type: Number, default: 0 },
      penalty_deducted: { type: Number, default: 0 },
      shipping_deduction: { type: Number, default: 0 },
      net_incentive: { type: Number, default: 0 },
      breakdown: { type: Schema.Types.Mixed, default: [] },
    },
  },
  { _id: false },
);

const manualIncentiveHistorySchema = new Schema<IManualIncentiveHistory>(
  {
    admin_id: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: [true, "Agent is required"],
      index: true,
    },
    created_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: [true, "Created by is required"],
    },
    date_from: {
      type: Date,
      required: [true, "Start date is required"],
    },
    date_to: {
      type: Date,
      required: [true, "End date is required"],
    },
    basic_salary: {
      type: Number,
      default: 0,
      min: [0, "Basic salary cannot be negative"],
    },
    entries: {
      type: [entrySchema],
      validate: {
        validator: (v: IManualIncentiveEntry[]) => v.length > 0,
        message: "At least one config entry is required",
      },
    },
    summary: {
      total_incentive_earned: { type: Number, default: 0 },
      total_penalty: { type: Number, default: 0 },
      total_shipping_deduction: { type: Number, default: 0 },
      total_net_incentive: { type: Number, default: 0 },
      gross_pay: { type: Number, default: 0 },
    },
    note: {
      type: String,
      maxlength: [500, "Note cannot exceed 500 characters"],
      default: "",
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete (ret as any).__v;
        return ret;
      },
    },
  },
);

manualIncentiveHistorySchema.index({ admin_id: 1, date_from: -1 });
manualIncentiveHistorySchema.index({ created_by: 1 });
manualIncentiveHistorySchema.index({ createdAt: -1 });

// Force re-register model to pick up schema changes (safe for Next.js HMR)
if (mongoose.models.ManualIncentiveHistory) {
  mongoose.deleteModel("ManualIncentiveHistory");
}

export const ManualIncentiveHistoryModel =
  mongoose.model<IManualIncentiveHistory>(
    "ManualIncentiveHistory",
    manualIncentiveHistorySchema,
  );
