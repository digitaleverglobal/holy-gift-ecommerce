/**
 * ═══════════════════════════════════════════════════════════════
 * ESCALATION CHAIN SCHEMA
 * ═══════════════════════════════════════════════════════════════
 *
 * Defines the escalation hierarchy for complaint teams.
 * Each chain specifies who gets notified at each escalation level.
 */

import mongoose, { Schema } from "mongoose";
import { IEscalationChain, IEscalationChainModel, IEscalationLevel } from "../types/escalationChain.types";

// Sub-schema for a single escalation level
const escalationLevelSchema = new Schema<IEscalationLevel>(
  {
    level: {
      type: Number,
      required: true,
      min: 1,
      max: 3,
      description: "Escalation level (1=Team Lead, 2=Manager, 3=Director)",
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: [50, "Level name cannot exceed 50 characters"],
      description: "Display name for this level (e.g., 'Team Lead', 'Manager')",
    },
    assigned_to: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
      description: "Admin user who receives escalations at this level",
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Invalid email format"],
      description: "Email for notifications (can be different from admin email)",
    },
    auto_notify_hours: {
      type: Number,
      default: 2,
      min: 0,
      max: 72,
      description: "Hours before SLA deadline to send automatic notification",
    },
    sla_response_hours: {
      type: Number,
      default: 4,
      min: 1,
      max: 168,
      description: "Expected response time in hours for this level",
    },
  },
  { _id: false }
);

// Main EscalationChain schema
const escalationChainSchema = new Schema<IEscalationChain>(
  {
    name: {
      type: String,
      required: [true, "Chain name is required"],
      trim: true,
      minlength: [2, "Chain name must be at least 2 characters"],
      maxlength: [100, "Chain name cannot exceed 100 characters"],
      description: "Name of this escalation chain",
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
      description: "Optional description of this escalation chain",
    },
    team: {
      type: Schema.Types.ObjectId,
      ref: "ComplaintTeam",
      required: [true, "Team reference is required"],
      description: "The complaint team this chain belongs to",
    },
    levels: {
      type: [escalationLevelSchema],
      required: [true, "At least one escalation level is required"],
      validate: {
        validator: function(levels: IEscalationLevel[]) {
          // Must have at least one level
          if (!levels || levels.length === 0) return false;

          // Levels must be unique and sequential (1, 2, 3...)
          const levelNumbers = levels.map(l => l.level).sort((a, b) => a - b);
          for (let i = 0; i < levelNumbers.length; i++) {
            if (levelNumbers[i] !== i + 1) return false;
          }

          return true;
        },
        message: "Levels must be unique and sequential starting from 1",
      },
    },
    is_active: {
      type: Boolean,
      default: true,
      description: "Whether this escalation chain is active",
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: {
      virtuals: true,
      transform: function (doc: any, ret: any) {
        ret.id = ret._id;
        delete ret._id;
        if (ret.__v !== undefined) {
          delete ret.__v;
        }

        // Transform populated assigned_to fields
        if (ret.levels && Array.isArray(ret.levels)) {
          ret.levels = ret.levels.map((level: any) => {
            if (level.assigned_to && typeof level.assigned_to === "object" && level.assigned_to._id) {
              return {
                ...level,
                assigned_to: {
                  id: level.assigned_to._id,
                  name: level.assigned_to.name || "Unknown",
                  email: level.assigned_to.email || "No email",
                  role: level.assigned_to.role || "admin",
                },
              };
            }
            return level;
          });
        }

        return ret;
      },
    },
  }
);

// ═══════════════════════════════════════════════════════════════
// INDEXES
// ═══════════════════════════════════════════════════════════════

escalationChainSchema.index({ team: 1 });
escalationChainSchema.index({ is_active: 1 });
escalationChainSchema.index({ "levels.level": 1 });
escalationChainSchema.index({ "levels.assigned_to": 1 });
escalationChainSchema.index({ created_at: -1 });

// ═══════════════════════════════════════════════════════════════
// STATIC METHODS
// ═══════════════════════════════════════════════════════════════

/**
 * Find active escalation chain for a team
 */
escalationChainSchema.statics.findByTeam = function(teamId: string) {
  return this.findOne({ team: teamId, is_active: true })
    .populate("levels.assigned_to", "name email role")
    .sort({ created_at: -1 });
};

/**
 * Find all escalation chains with optional filtering
 */
escalationChainSchema.statics.findAllWithFilters = function(filters: {
  team_id?: string;
  is_active?: boolean;
}) {
  const query: any = {};

  if (filters.team_id) {
    query.team = filters.team_id;
  }
  if (filters.is_active !== undefined) {
    query.is_active = filters.is_active;
  }

  return this.find(query)
    .populate("team", "team_name team_code")
    .populate("levels.assigned_to", "name email role")
    .sort({ created_at: -1 });
};

/**
 * Get escalation target for a specific level
 */
escalationChainSchema.statics.getEscalationTarget = async function(
  teamId: string,
  targetLevel: number
) {
  const chain = await this.findOne({ team: teamId, is_active: true })
    .populate("levels.assigned_to", "name email role")
    .lean();

  if (!chain) return null;

  const level = chain.levels.find((l: any) => l.level === targetLevel);
  if (!level) return null;

  return {
    level: level.level,
    name: level.name,
    assigned_to: level.assigned_to,
    email: level.email,
    auto_notify_hours: level.auto_notify_hours,
    sla_response_hours: level.sla_response_hours,
  };
};

// ═══════════════════════════════════════════════════════════════
// EXPORT
// ═══════════════════════════════════════════════════════════════

export const EscalationChainModel =
  mongoose.models.EscalationChain ||
  mongoose.model<IEscalationChain, IEscalationChainModel>(
    "EscalationChain",
    escalationChainSchema
  );
