import mongoose, { Schema } from "mongoose";
import { IAgentRoleHistory } from "../types/agent.types";

const agentRoleHistorySchema = new Schema<IAgentRoleHistory>(
  {
    admin_id: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: [true, "Admin ID is required"],
      index: true,
    },
    agent_type: {
      type: String,
      enum: {
        values: ["CS", "TS"],
        message: "Agent type must be either CS or TS",
      },
      required: [true, "Agent type is required"],
    },
    config_id: {
      type: Schema.Types.ObjectId,
      ref: "AgentConfig",
      required: false, // Optional for backward compatibility
      index: true,
    },
    start_date: {
      type: Date,
      required: [true, "Start date is required"],
      index: true,
    },
    end_date: {
      type: Date,
      default: null, // null means currently active
    },
    changed_by: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: [true, "Changed by admin ID is required"],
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

// Compound indexes for efficient queries
agentRoleHistorySchema.index({ admin_id: 1, start_date: -1 });
agentRoleHistorySchema.index({ admin_id: 1, end_date: 1 });

// Static method to get current role
agentRoleHistorySchema.statics.getCurrentRole = async function (
  admin_id: mongoose.Types.ObjectId,
) {
  return this.findOne({
    admin_id,
    end_date: null,
  }).sort({ start_date: -1 });
};

// Static method to get role history for a date range
agentRoleHistorySchema.statics.getRoleHistoryForPeriod = async function (
  admin_id: mongoose.Types.ObjectId,
  startDate: Date,
  endDate: Date,
) {
  return this.find({
    admin_id,
    $or: [
      {
        start_date: { $lte: endDate },
        end_date: { $gte: startDate },
      },
      {
        start_date: { $lte: endDate },
        end_date: null,
      },
    ],
  }).sort({ start_date: 1 });
};

// Prevent duplicate model compilation
export const AgentRoleHistoryModel =
  mongoose.models.AgentRoleHistory ||
  mongoose.model<IAgentRoleHistory>("AgentRoleHistory", agentRoleHistorySchema);
