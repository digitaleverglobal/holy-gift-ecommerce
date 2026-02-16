import mongoose, { Schema } from "mongoose";
import { IAgentConfig } from "../types/agent.types";

const agentConfigSchema = new Schema<IAgentConfig>(
  {
    config_name: {
      type: String,
      required: [true, "Configuration name is required"],
      trim: true,
      maxlength: [100, "Configuration name cannot exceed 100 characters"],
    },
    agent_type: {
      type: String,
      enum: {
        values: ["CS", "TS"],
        message: "Agent type must be either CS or TS",
      },
      required: [true, "Agent type is required"],
    },
    monthly_target: {
      confirmed_orders: {
        type: Number,
        default: 0,
        min: [0, "Confirmed orders target cannot be negative"],
      },
      sales_amount: {
        type: Number,
        default: 0,
        min: [0, "Sales amount target cannot be negative"],
      },
    },
    incentive: {
      type: {
        type: String,
        enum: {
          values: ["percentage", "flat"],
          message: "Incentive type must be either percentage or flat",
        },
        required: [true, "Incentive type is required"],
      },
      value: {
        type: Number,
        required: [true, "Incentive value is required"],
        min: [0, "Incentive value cannot be negative"],
      },
    },
    return_limit: {
      max_percentage: {
        type: Number,
        default: 10,
        min: [0, "Return limit percentage cannot be negative"],
        max: [100, "Return limit percentage cannot exceed 100"],
      },
      penalty_per_parcel: {
        type: Number,
        default: 0,
        min: [0, "Penalty per parcel cannot be negative"],
      },
    },
    shipping_deduction_per_order: {
      type: Number,
      default: 0,
      min: [0, "Shipping deduction cannot be negative"],
    },
    status: {
      type: String,
      enum: {
        values: ["active", "inactive"],
        message: "Status must be either active or inactive",
      },
      default: "active",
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

// Indexes for better query performance
agentConfigSchema.index({ agent_type: 1, status: 1 });
agentConfigSchema.index({ config_name: 1, agent_type: 1 });

// Prevent duplicate model compilation
export const AgentConfigModel =
  mongoose.models.AgentConfig ||
  mongoose.model<IAgentConfig>("AgentConfig", agentConfigSchema);
