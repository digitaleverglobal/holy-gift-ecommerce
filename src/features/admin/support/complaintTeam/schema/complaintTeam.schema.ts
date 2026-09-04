import mongoose, { Schema } from "mongoose";
import {
  IComplaintTeam,
  IComplaintTeamModel,
  ITeamMember,
  TeamSpecialization,
} from "../types/complaintTeam.types";

// Sub-schema for team members
const teamMemberSchema = new Schema<ITeamMember>(
  {
    agent: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
    },
    role_in_team: {
      type: String,
      enum: {
        values: ["agent", "senior_agent"],
        message: "Role must be agent or senior_agent",
      },
      default: "agent",
    },
    joined_at: {
      type: Date,
      default: Date.now,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const complaintTeamSchema = new Schema<IComplaintTeam>(
  {
    team_name: {
      type: String,
      required: [true, "Team name is required"],
      trim: true,
      minlength: [2, "Team name must be at least 2 characters"],
      maxlength: [100, "Team name cannot exceed 100 characters"],
    },
    team_code: {
      type: String,
      required: [true, "Team code is required"],
      unique: true,
      trim: true,
      uppercase: true,
      minlength: [3, "Team code must be at least 3 characters"],
      maxlength: [20, "Team code cannot exceed 20 characters"],
      match: [/^[A-Z0-9-]+$/, "Team code can only contain uppercase letters, numbers, and hyphens"],
    },
    team_description: {
      type: String,
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    team_leader: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: [true, "Team leader is required"],
    },
    team_members: {
      type: [teamMemberSchema],
      default: [],
    },
    team_specialization: {
      type: String,
      enum: {
        values: ["general", "billing", "technical", "shipping", "product", "refund", "other"],
        message: "Invalid specialization type",
      },
      default: "general",
    },

    // SLA Configuration
    sla_config: {
      critical_hours: {
        type: Number,
        default: 4,
        min: [1, "Critical hours must be at least 1"],
        max: [24, "Critical hours cannot exceed 24"],
      },
      urgent_hours: {
        type: Number,
        default: 24,
        min: [4, "Urgent hours must be at least 4"],
        max: [72, "Urgent hours cannot exceed 72"],
      },
      normal_hours: {
        type: Number,
        default: 72,
        min: [24, "Normal hours must be at least 24"],
        max: [168, "Normal hours cannot exceed 168 (7 days)"],
      },
    },

    // Escalation Configuration
    escalation_config: {
      level_1_hours: {
        type: Number,
        default: 2, // Default: 2 hours for critical
        min: [1, "Level 1 hours must be at least 1"],
      },
      level_2_hours: {
        type: Number,
        default: 3, // Default: 3 hours for critical
        min: [1, "Level 2 hours must be at least 1"],
      },
      level_3_hours: {
        type: Number,
        default: 4, // Default: 4 hours for critical
        min: [1, "Level 3 hours must be at least 1"],
      },
      auto_escalate: {
        type: Boolean,
        default: true, // Auto-escalate when SLA is breached
      },
    },

    // 🆕 NEW: Escalation Chain Reference
    escalation_chain: {
      type: Schema.Types.ObjectId,
      ref: "EscalationChain",
      description: "Reference to the escalation chain defining who gets notified at each level",
    },

    status: {
      type: String,
      enum: {
        values: ["active", "inactive"],
        message: "Status must be active or inactive",
      },
      default: "active",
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

        // Transform team_leader
        if (doc.team_leader && typeof doc.team_leader === "object" && doc.team_leader._id) {
          ret.team_leader = {
            id: doc.team_leader._id,
            name: doc.team_leader.name || "Unknown",
            email: doc.team_leader.email || "No email",
            role: doc.team_leader.role || "admin",
          };
        }

        // Transform team_members
        if (doc.team_members && Array.isArray(doc.team_members)) {
          ret.team_members = doc.team_members.map((member: any) => {
            if (member.agent && typeof member.agent === "object" && member.agent._id) {
              return {
                agent: {
                  id: member.agent._id,
                  name: member.agent.name || "Unknown",
                  email: member.agent.email || "No email",
                  role: member.agent.role || "admin",
                },
                role_in_team: member.role_in_team,
                joined_at: member.joined_at,
                active: member.active,
              };
            }
            return member;
          });
        }

        return ret;
      },
    },
  }
);

// ═══════════════════════════════════════════════════════════════
// VIRTUAL FIELDS
// ═══════════════════════════════════════════════════════════════

// Virtual: Count of active members
complaintTeamSchema.virtual("active_members_count").get(function () {
  if (!this.team_members || !Array.isArray(this.team_members)) {
    return 0;
  }
  return this.team_members.filter((m: ITeamMember) => m.active).length;
});

// ═══════════════════════════════════════════════════════════════
// INDEXES for performance
// ═══════════════════════════════════════════════════════════════

complaintTeamSchema.index({ team_code: 1 }, { unique: true });
complaintTeamSchema.index({ status: 1 });
complaintTeamSchema.index({ team_specialization: 1 });
complaintTeamSchema.index({ team_leader: 1 });
complaintTeamSchema.index({ "team_members.agent": 1 });
complaintTeamSchema.index({ "team_members.active": 1 });
complaintTeamSchema.index({ created_at: -1 });

// ═══════════════════════════════════════════════════════════════
// STATIC METHODS
// ═══════════════════════════════════════════════════════════════

// Find team by team code
complaintTeamSchema.statics.findByTeamCode = function (teamCode: string) {
  return this.findOne({ team_code: teamCode.toUpperCase() });
};

// Find all active teams
complaintTeamSchema.statics.findActiveTeams = function () {
  return this.find({ status: "active" })
    .populate("team_leader")
    .populate("team_members.agent")
    .sort({ team_name: 1 });
};

// Find teams by specialization
complaintTeamSchema.statics.findBySpecialization = function (specialization: TeamSpecialization) {
  return this.find({ team_specialization: specialization, status: "active" })
    .populate("team_leader")
    .populate("team_members.agent")
    .sort({ team_name: 1 });
};

// Find all teams a member belongs to
complaintTeamSchema.statics.findTeamForMember = function (agentId: string) {
  return this.find({
    "team_members.agent": agentId,
    "team_members.active": true,
    status: "active",
  })
    .populate("team_leader")
    .populate("team_members.agent");
};

// Add a member to a team
complaintTeamSchema.statics.addMember = async function (
  teamId: string,
  agentId: string,
  role: "agent" | "senior_agent" = "agent"
) {
  const team = await this.findById(teamId);
  if (!team) return null;

  // Check if agent is already a member
  const existingMember = team.team_members.find(
    (m: ITeamMember) => m.agent.toString() === agentId && m.active
  );

  if (existingMember) {
    // Reactivate if inactive
    existingMember.active = true;
    existingMember.role_in_team = role;
  } else {
    // Add new member
    team.team_members.push({
      agent: new mongoose.Types.ObjectId(agentId),
      role_in_team: role,
      joined_at: new Date(),
      active: true,
    });
  }

  return await team.save();
};

// Remove/deactivate a member from a team
complaintTeamSchema.statics.removeMember = async function (teamId: string, agentId: string) {
  const team = await this.findById(teamId);
  if (!team) return null;

  const member = team.team_members.find(
    (m: ITeamMember) => m.agent.toString() === agentId && m.active
  );

  if (member) {
    member.active = false;
  }

  return await team.save();
};

// Check if a member is active in a team
complaintTeamSchema.statics.isMemberActive = async function (teamId: string, agentId: string) {
  const team = await this.findById(teamId);
  if (!team) return false;

  const member = team.team_members.find(
    (m: ITeamMember) => m.agent.toString() === agentId && m.active
  );

  return !!member;
};

// ═══════════════════════════════════════════════════════════════
// PRE-SAVE HOOKS
// ═══════════════════════════════════════════════════════════════

// Generate team code from team name if not provided
complaintTeamSchema.pre("save", function (next) {
  if (this.isNew && !this.team_code && this.team_name) {
    // Generate team code from specialization and name
    const specializationPrefix = {
      general: "TEAM",
      billing: "BILL",
      technical: "TECH",
      shipping: "SHIP",
      product: "PROD",
      refund: "REFD",
      other: "OTHR",
    };

    const prefix = specializationPrefix[this.team_specialization] || "TEAM";
    const suffix = this.team_name
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .substring(0, 5);

    this.team_code = `${prefix}-${suffix}`;
  }

  next();
});

// ═══════════════════════════════════════════════════════════════
// EXPORT
// ═══════════════════════════════════════════════════════════════

export const ComplaintTeamModel =
  mongoose.models.ComplaintTeam ||
  mongoose.model<IComplaintTeam, IComplaintTeamModel>("ComplaintTeam", complaintTeamSchema);
