/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT ESCALATION SERVICE
 * ═══════════════════════════════════════════════════════════════
 *
 * This service handles:
 * 1. Manual escalation of complaints
 * 2. Automatic escalation triggers
 * 3. Escalation level management
 * 4. Escalation history tracking
 * 5. Escalation workflow rules
 *
 * Escalation Levels:
 * - Level 0: Assigned Agent (default)
 * - Level 1: Team Lead
 * - Level 2: Department Manager
 * - Level 3: Director / CEO
 */

import { SupportModel } from "../../support/schema/support.schema";
import { AdminModel } from "@/database/models";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface EscalationRequest {
  complaint_id: string;
  to_level: number; // 1, 2, or 3
  escalated_by: string; // Admin user ID
  reason: string;
  notify_recipients?: string[]; // Additional recipients to notify
}

export interface EscalationResult {
  success: boolean;
  complaint_id?: string;
  ticket_number?: string;
  from_level?: number;
  to_level?: number;
  escalated_to?: {
    user_id: string;
    user_name: string;
    role: string;
  };
  escalated_at?: Date;
  reason?: string;
  error?: string;
}

export interface EscalationRule {
  condition: string; // "sla_breach", "customer_escalation", "high_priority_stuck", "no_response"
  escalate_to_level: number;
  auto_escalate: boolean;
  time_threshold_hours?: number;
}

export interface EscalationHistory {
  ticket_number: string;
  escalations: Array<{
    escalated_at: Date;
    from_level: number;
    to_level: number;
    escalated_by: string;
    escalated_by_name: string;
    escalated_to: string;
    escalated_to_name: string;
    reason: string;
  }>;
}

// ═══════════════════════════════════════════════════════════════
// ESCALATION CONFIGURATION
// ═══════════════════════════════════════════════════════════════

/**
 * Default escalation rules per level
 */
const DEFAULT_ESCALATION_RULES: EscalationRule[] = [
  {
    condition: "sla_breach",
    escalate_to_level: 1,
    auto_escalate: true,
  },
  {
    condition: "customer_escalation",
    escalate_to_level: 2,
    auto_escalate: false,
  },
  {
    condition: "high_priority_stuck",
    escalate_to_level: 1,
    auto_escalate: true,
    time_threshold_hours: 48,
  },
  {
    condition: "no_response",
    escalate_to_level: 1,
    auto_escalate: true,
    time_threshold_hours: 24,
  },
];

/**
 * Get escalation target for a given level
 */
async function getEscalationTarget(
  complaintId: string,
  targetLevel: number
): Promise<{ user_id: string; user_name: string; role: string } | null> {
  try {
    const complaint = await SupportModel.findById(complaintId)
      .populate("complaint_team")
      .lean() as any;

    if (!complaint) {
      return null;
    }

    const team = complaint.complaint_team;

    switch (targetLevel) {
      case 1:
        // Escalate to team leader
        if (team?.team_leader) {
          const leader = await AdminModel.findById(team.team_leader).lean() as any;
          if (leader) {
            return {
              user_id: leader._id?.toString() || team.team_leader.toString(),
              user_name: leader.name || "Unknown",
              role: leader.role || "team_lead",
            };
          }
        }
        // Fallback: Find any senior agent in the team
        if (team?.team_members) {
          const seniorAgent = team.team_members.find(
            (m: any) => m.role_in_team === "senior_agent" && m.active
          );
          if (seniorAgent) {
            const agent = await AdminModel.findById(seniorAgent.agent).lean() as any;
            if (agent) {
              return {
                user_id: agent._id?.toString() || seniorAgent.agent.toString(),
                user_name: agent.name || "Unknown",
                role: agent.role || "senior_agent",
              };
            }
          }
        }
        break;

      case 2:
        // Escalate to department manager
        // This would need to be configured in team settings or org structure
        if (team?.escalation_config?.manager_id) {
          const manager = await AdminModel.findById(team.escalation_config.manager_id).lean() as any;
          if (manager) {
            return {
              user_id: manager._id?.toString() || team.escalation_config.manager_id.toString(),
              user_name: manager.name || "Unknown",
              role: manager.role || "manager",
            };
          }
        }
        // Fallback: Find admin with manager role
        const managerAdmin = await AdminModel.findOne({ role: "manager" }).lean() as any;
        if (managerAdmin) {
          return {
            user_id: managerAdmin._id?.toString() || managerAdmin.toString(),
            user_name: managerAdmin.name || "Unknown",
            role: "manager",
          };
        }
        break;

      case 3:
        // Escalate to director / CEO
        if (team?.escalation_config?.director_id) {
          const director = await AdminModel.findById(team.escalation_config.director_id).lean() as any;
          if (director) {
            return {
              user_id: director._id?.toString() || team.escalation_config.director_id.toString(),
              user_name: director.name || "Unknown",
              role: director.role || "director",
            };
          }
        }
        // Fallback: Find admin with director role or master admin
        const directorAdmin = await AdminModel.findOne({
          $or: [{ role: "director" }, { role: "master_admin" }],
        }).lean() as any;
        if (directorAdmin) {
          return {
            user_id: directorAdmin._id?.toString() || directorAdmin.toString(),
            user_name: directorAdmin.name || "Unknown",
            role: "director",
          };
        }
        break;

      default:
        return null;
    }

    return null;
  } catch (error) {
    console.error("Error getting escalation target:", error);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════════
// ESCALATION FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Escalate a complaint to the next level
 */
export async function escalateComplaint(
  request: EscalationRequest
): Promise<EscalationResult> {
  try {
    // Get the complaint
    const complaint = await SupportModel.findById(request.complaint_id)
      .populate("complaint_team")
      .populate("assign_to")
      .lean() as any;

    if (!complaint) {
      return {
        success: false,
        error: "Complaint not found",
      };
    }

    if (complaint.ticket_type !== "complaint") {
      return {
        success: false,
        error: "Cannot escalate non-complaint tickets",
      };
    }

    const currentLevel = complaint.escalation_level || 0;
    const targetLevel = request.to_level;

    // Validate escalation level
    if (targetLevel <= currentLevel) {
      return {
        success: false,
        error: `Cannot escalate to level ${targetLevel}. Current level is ${currentLevel}.`,
      };
    }

    if (targetLevel > 3) {
      return {
        success: false,
        error: "Cannot escalate beyond level 3 (Director level)",
      };
    }

    // Get escalation target
    const escalationTarget = await getEscalationTarget(request.complaint_id, targetLevel);

    if (!escalationTarget) {
      return {
        success: false,
        error: `No escalation target found for level ${targetLevel}`,
      };
    }

    // Get escalator details
    const escalator = await AdminModel.findById(request.escalated_by).lean() as any;
    const _escalatorName = escalator?.name || "Unknown";

    // Update complaint
    const updateData: any = {
      escalation_level: targetLevel,
      assign_to: escalationTarget.user_id,
    };

    // Update priority for escalated complaints
    if (targetLevel >= 2 && complaint.priority !== "high") {
      updateData.priority = "high";
    }

    await SupportModel.findByIdAndUpdate(request.complaint_id, updateData);

    // Add to reassignment history
    await SupportModel.findByIdAndUpdate(request.complaint_id, {
      $push: {
        reassignment_history: {
          from: complaint.assign_to,
          to: escalationTarget.user_id,
          reassigned_by: request.escalated_by,
          reassigned_at: new Date(),
          reason: request.reason,
        },
      },
    });

    // TODO: Send notification to escalation target
    // await sendEscalationNotification(complaint, escalationTarget, request);

    return {
      success: true,
      complaint_id: request.complaint_id,
      ticket_number: complaint.ticket_number,
      from_level: currentLevel,
      to_level: targetLevel,
      escalated_to: escalationTarget,
      escalated_at: new Date(),
      reason: request.reason,
    };
  } catch (error) {
    console.error("Error escalating complaint:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error escalating complaint",
    };
  }
}

/**
 * Check if a complaint should be auto-escalated based on rules
 */
export async function checkAutoEscalationRules(
  complaintId: string
): Promise<{
  should_escalate: boolean;
  to_level: number;
  rule?: EscalationRule;
  reason?: string;
}> {
  try {
    const complaint = await SupportModel.findById(complaintId).lean() as any;

    if (!complaint || complaint.ticket_type !== "complaint") {
      return { should_escalate: false, to_level: 0 };
    }

    const currentLevel = complaint.escalation_level || 0;
    const createdAt = complaint.created_at as Date;
    const now = new Date();
    const hoursSinceCreation = (now.getTime() - createdAt.getTime()) / (60 * 60 * 1000);

    // Check SLA breach
    const slaDeadline = complaint.sla_deadline as Date;
    if (slaDeadline && now > slaDeadline) {
      const rule = DEFAULT_ESCALATION_RULES.find((r) => r.condition === "sla_breach");
      if (rule && rule.auto_escalate && currentLevel < rule.escalate_to_level) {
        return {
          should_escalate: true,
          to_level: rule.escalate_to_level,
          rule,
          reason: "SLA deadline breached",
        };
      }
    }

    // Check high priority stuck
    if (complaint.priority === "high" && complaint.status === "inprogress") {
      const rule = DEFAULT_ESCALATION_RULES.find((r) => r.condition === "high_priority_stuck");
      if (rule && rule.time_threshold_hours && hoursSinceCreation > rule.time_threshold_hours) {
        if (rule.auto_escalate && currentLevel < rule.escalate_to_level) {
          return {
            should_escalate: true,
            to_level: rule.escalate_to_level,
            rule,
            reason: `High priority complaint unresolved for ${Math.round(hoursSinceCreation)} hours`,
          };
        }
      }
    }

    // Check no response
    const firstResponseAt = complaint.first_response_at as Date;
    if (!firstResponseAt) {
      const rule = DEFAULT_ESCALATION_RULES.find((r) => r.condition === "no_response");
      if (rule && rule.time_threshold_hours && hoursSinceCreation > rule.time_threshold_hours) {
        if (rule.auto_escalate && currentLevel < rule.escalate_to_level) {
          return {
            should_escalate: true,
            to_level: rule.escalate_to_level,
            rule,
            reason: `No response for ${Math.round(hoursSinceCreation)} hours`,
          };
        }
      }
    }

    return { should_escalate: false, to_level: 0 };
  } catch (error) {
    console.error("Error checking auto-escalation rules:", error);
    return { should_escalate: false, to_level: 0 };
  }
}

/**
 * Get escalation history for a complaint
 */
export async function getEscalationHistory(
  complaintId: string
): Promise<EscalationHistory | null> {
  try {
    const complaint = await SupportModel.findById(complaintId).lean() as any;

    if (!complaint) {
      return null;
    }

    const reassignmentHistory = (complaint.reassignment_history || []) as any[];

    // Filter for escalations only (reasons containing "escalat")
    const escalations = reassignmentHistory
      .filter((h) => h.reason?.toLowerCase().includes("escalat"))
      .map((h: any) => ({
        escalated_at: h.reassigned_at,
        from_level: 0, // Would need to be tracked separately
        to_level: 0, // Would need to be tracked separately
        escalated_by: h.reassigned_by?.toString() || "",
        escalated_by_name: "Unknown", // Would need population
        escalated_to: h.to?.toString() || "",
        escalated_to_name: "Unknown", // Would need population
        reason: h.reason,
      }));

    return {
      ticket_number: complaint.ticket_number,
      escalations,
    };
  } catch (error) {
    console.error("Error getting escalation history:", error);
    return null;
  }
}

/**
 * Get all escalated complaints
 */
export async function getEscalatedComplaints(filters?: {
  level?: number;
  team_id?: string;
  agent_id?: string;
}): Promise<any[]> {
  try {
    const matchFilter: any = {
      ticket_type: "complaint",
      escalation_level: { $gt: 0 },
      status: { $in: ["pending", "inprogress"] },
    };

    if (filters?.level !== undefined) {
      matchFilter.escalation_level = filters.level;
    }

    if (filters?.team_id) {
      matchFilter.complaint_team = filters.team_id;
    }

    if (filters?.agent_id) {
      matchFilter.assign_to = filters.agent_id;
    }

    const complaints = await SupportModel.find(matchFilter)
      .populate("support_category")
      .populate("complaint_team")
      .populate("assign_to")
      .sort({ escalation_level: -1, created_at: -1 })
      .lean();

    return complaints;
  } catch (error) {
    console.error("Error getting escalated complaints:", error);
    return [];
  }
}

/**
 * De-escalate a complaint (lower the escalation level)
 * This should be used sparingly and typically requires higher permissions
 */
export async function deEscalateComplaint(
  complaintId: string,
  deescalated_by: string,
  targetLevel: number,
  reason: string
): Promise<EscalationResult> {
  try {
    const complaint = await SupportModel.findById(complaintId).lean();

    if (!complaint) {
      return {
        success: false,
        error: "Complaint not found",
      };
    }

    const currentLevel = complaint.escalation_level || 0;

    if (targetLevel >= currentLevel) {
      return {
        success: false,
        error: `Target level ${targetLevel} is not lower than current level ${currentLevel}`,
      };
    }

    // Update complaint
    await SupportModel.findByIdAndUpdate(complaintId, {
      escalation_level: targetLevel,
    });

    // Add to reassignment history
    await SupportModel.findByIdAndUpdate(complaintId, {
      $push: {
        reassignment_history: {
          from: complaint.assign_to,
          to: complaint.assign_to, // Keeping same assignee for now
          reassigned_by: deescalated_by,
          reassigned_at: new Date(),
          reason: `De-escalated from level ${currentLevel} to ${targetLevel}: ${reason}`,
        },
      },
    });

    return {
      success: true,
      complaint_id: complaintId,
      ticket_number: complaint.ticket_number,
      from_level: currentLevel,
      to_level: targetLevel,
      escalated_at: new Date(),
      reason,
    };
  } catch (error) {
    console.error("Error de-escalating complaint:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error de-escalating complaint",
    };
  }
}
