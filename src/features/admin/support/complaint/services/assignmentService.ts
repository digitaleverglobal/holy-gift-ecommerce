/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT AUTO-ASSIGNMENT SERVICE
 * ═══════════════════════════════════════════════════════════════
 *
 * This service handles:
 * 1. Auto-assignment of complaints to appropriate teams
 * 2. Workload-based agent assignment within teams
 * 3. SLA-aware assignment prioritization
 */

import { SupportModel } from "../../support/schema/support.schema";
import { ComplaintTeamModel } from "../../complaintTeam/schema/complaintTeam.schema";
import { AdminModel } from "@/database/models";
import mongoose from "mongoose";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface AgentWorkload {
  agent_id: string;
  agent_name: string;
  agent_email: string;
  role_in_team: "agent" | "senior_agent";
  open_complaints: number;
  critical_complaints: number;
  sla_at_risk: number; // SLA breach in next 4 hours
  workload_score: number; // Lower is better
  is_available: boolean;
}

export interface TeamAssignmentResult {
  success: boolean;
  team_id?: string;
  team_name?: string;
  team_code?: string;
  assigned_agent_id?: string;
  assigned_agent_name?: string;
  assignment_method: "auto_team" | "manual_team" | "unassigned";
  reason?: string;
}

export interface AssignmentOptions {
  priority: "critical" | "urgent" | "normal";
  category_id: string;
  preferred_team_id?: string;
  preferred_agent_id?: string;
  skip_workload_balance?: boolean;
}

// ═══════════════════════════════════════════════════════════════
// CATEGORY TO SPECIALIZATION MAPPING
// ═══════════════════════════════════════════════════════════════

/**
 * Maps support categories to team specializations
 * In production, this could be configured per category
 */
const CATEGORY_SPECIALIZATION_MAP: Record<string, string[]> = {
  // Default fallback
  default: ["general"],

  // Common category patterns - will be matched by category name keywords
  billing: ["billing"],
  payment: ["billing"],
  refund: ["refund", "billing"],
  technical: ["technical"],
  product: ["product"],
  delivery: ["delivery"],
  shipping: ["delivery"],
  order: ["general"],
  general: ["general"],
};

/**
 * Find matching specializations based on category name
 */
function getSpecializationsForCategory(categoryName: string): string[] {
  const lowerName = categoryName.toLowerCase();

  for (const [keyword, specializations] of Object.entries(CATEGORY_SPECIALIZATION_MAP)) {
    if (keyword !== "default" && lowerName.includes(keyword)) {
      return specializations;
    }
  }

  return CATEGORY_SPECIALIZATION_MAP.default;
}

// ═══════════════════════════════════════════════════════════════
// WORKLOAD CALCULATION
// ═══════════════════════════════════════════════════════════════

/**
 * Calculate workload score for an agent
 * Lower score = less loaded = preferred
 *
 * Formula:
 * - Open complaints: +10 points each
 * - Critical complaints: +20 points each (extra weight)
 * - SLA at risk complaints: +15 points each
 */
function calculateWorkloadScore(workload: {
  open_complaints: number;
  critical_complaints: number;
  sla_at_risk: number;
}): number {
  return (
    workload.open_complaints * 10 +
    workload.critical_complaints * 20 +
    workload.sla_at_risk * 15
  );
}

/**
 * Get workload for all active agents in a team
 */
async function getTeamAgentWorkloads(
  teamId: string
): Promise<AgentWorkload[]> {
  const team = await ComplaintTeamModel.findById(teamId)
    .populate("team_members.agent")
    .lean() as any;

  if (!team || !team.team_members || team.team_members.length === 0) {
    return [];
  }

  // Filter active members
  const activeMembers = (team.team_members as any[])
    .filter((m) => m.active)
    .map((m) => ({
      agent_id: m.agent._id.toString(),
      agent_name: m.agent.name || "Unknown",
      agent_email: m.agent.email || "",
      role_in_team: m.role_in_team,
    }));

  if (activeMembers.length === 0) {
    return [];
  }

  // Get current workload for each agent
  const agentIds = activeMembers.map((m) => new mongoose.Types.ObjectId(m.agent_id));

  // Count open complaints per agent
  const fourHoursFromNow = new Date(Date.now() + 4 * 60 * 60 * 1000);

  const workloadAggregation = await SupportModel.aggregate([
    {
      $match: {
        ticket_type: "complaint",
        status: { $in: ["pending", "inprogress"] },
        assign_to: { $in: agentIds },
      },
    },
    {
      $group: {
        _id: "$assign_to",
        open_complaints: { $sum: 1 },
        critical_complaints: {
          $sum: {
            $cond: [
              { $eq: ["$priority", "high"] },
              1,
              0,
            ],
          },
        },
        sla_at_risk: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ["$sla_deadline", null] },
                  { $lte: ["$sla_deadline", fourHoursFromNow] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
  ]);

  // Map workload to agents
  const workloadMap = new Map<
    string,
    { open_complaints: number; critical_complaints: number; sla_at_risk: number }
  >();

  for (const item of workloadAggregation) {
    workloadMap.set(item._id.toString(), {
      open_complaints: item.open_complaints || 0,
      critical_complaints: item.critical_complaints || 0,
      sla_at_risk: item.sla_at_risk || 0,
    });
  }

  // Build result with workload scores
  return activeMembers.map((member) => {
    const workload = workloadMap.get(member.agent_id) || {
      open_complaints: 0,
      critical_complaints: 0,
      sla_at_risk: 0,
    };

    const workloadScore = calculateWorkloadScore(workload);

    return {
      ...member,
      ...workload,
      workload_score: workloadScore,
      is_available: workloadScore < 50, // Considered available if score < 50
    };
  });
}

// ═══════════════════════════════════════════════════════════════
// TEAM ASSIGNMENT
// ═══════════════════════════════════════════════════════════════

/**
 * Find the best team for a complaint based on category and priority
 */
async function findBestTeam(
  category_id: string,
  priority: "critical" | "urgent" | "normal"
): Promise<{ team_id: string; team_name: string; team_code: string } | null> {
  // Get category details
  const { SupportTicketCategoryModel } = await import("../../../support/supportTicketCategory/schema/supportTicketCategory.schema");
  const category = await SupportTicketCategoryModel.findById(category_id).lean() as any;

  if (!category) {
    return null;
  }

  // Get matching specializations
  const specializations = getSpecializationsForCategory(
    category.category_name || ""
  );

  // Find active teams with matching specializations
  const teams = await ComplaintTeamModel.find({
    team_specialization: { $in: specializations },
    status: "active",
  })
    .populate("team_leader")
    .lean()
    .exec() as any[];

  if (teams.length === 0) {
    // Fallback to general team if no specialized team found
    const generalTeam = await ComplaintTeamModel.findOne({
      team_specialization: "general",
      status: "active",
    }).lean().exec() as any;

    if (!generalTeam) {
      return null;
    }

    return {
      team_id: generalTeam._id.toString(),
      team_name: generalTeam.team_name,
      team_code: generalTeam.team_code,
    };
  }

  // For critical priority, prefer team with most active members
  if (priority === "critical") {
    const sortedTeams = teams.sort((a: any, b: any) => {
      const aMembers = a.team_members?.filter((m: any) => m.active)?.length || 0;
      const bMembers = b.team_members?.filter((m: any) => m.active)?.length || 0;
      return bMembers - aMembers;
    });

    const bestTeam = sortedTeams[0];
    return {
      team_id: bestTeam._id.toString(),
      team_name: bestTeam.team_name,
      team_code: bestTeam.team_code,
    };
  }

  // For normal/urgent, pick team with least open complaints
  const teamIds = teams.map((t: any) => t._id);

  const complaintCounts = await SupportModel.aggregate([
    {
      $match: {
        ticket_type: "complaint",
        status: { $in: ["pending", "inprogress"] },
        complaint_team: { $in: teamIds },
      },
    },
    {
      $group: {
        _id: "$complaint_team",
        count: { $sum: 1 },
      },
    },
  ]);

  const countMap = new Map<string, number>();
  for (const item of complaintCounts) {
    countMap.set(item._id.toString(), item.count);
  }

  // Sort by complaint count (ascending)
  const sortedTeams = [...teams].sort((a: any, b: any) => {
    const aCount = countMap.get(a._id.toString()) || 0;
    const bCount = countMap.get(b._id.toString()) || 0;
    return aCount - bCount;
  });

  const bestTeam = sortedTeams[0];
  return {
    team_id: bestTeam._id.toString(),
    team_name: bestTeam.team_name,
    team_code: bestTeam.team_code,
  };
}

// ═══════════════════════════════════════════════════════════════
// AGENT ASSIGNMENT
// ═══════════════════════════════════════════════════════════════

/**
 * Find the best agent in a team based on workload
 */
async function findBestAgent(
  teamId: string,
  priority: "critical" | "urgent" | "normal",
  options: AssignmentOptions
): Promise<{ agent_id: string; agent_name: string } | null> {
  // If specific agent is preferred, use them
  if (options.preferred_agent_id) {
    const agent = await AdminModel.findById(options.preferred_agent_id).lean() as any;
    if (agent) {
      // Verify agent is in the team
      const team = await ComplaintTeamModel.findOne({
        _id: teamId,
        "team_members.agent": options.preferred_agent_id,
        "team_members.active": true,
      }).lean() as any;

      if (team) {
        return {
          agent_id: agent._id.toString(),
          agent_name: agent.name || "Unknown",
        };
      }
    }
  }

  // Get all agent workloads
  const workloads = await getTeamAgentWorkloads(teamId);

  if (workloads.length === 0) {
    return null;
  }

  // For critical priority, prefer senior agents with low workload
  if (priority === "critical") {
    const seniorAgents = workloads.filter((w) => w.role_in_team === "senior_agent");
    const candidates = seniorAgents.length > 0 ? seniorAgents : workloads;

    const best = candidates.sort((a, b) => a.workload_score - b.workload_score)[0];
    return {
      agent_id: best.agent_id,
      agent_name: best.agent_name,
    };
  }

  // For normal/urgent, pick least loaded agent
  const sortedWorkloads = workloads.sort((a, b) => a.workload_score - b.workload_score);
  const best = sortedWorkloads[0];

  return {
    agent_id: best.agent_id,
    agent_name: best.agent_name,
  };
}

// ═══════════════════════════════════════════════════════════════
// MAIN ASSIGNMENT FUNCTION
// ═══════════════════════════════════════════════════════════════

/**
 * Auto-assign a complaint to a team and agent
 * If complaintId is null/string, returns assignment data without updating database
 */
export async function autoAssignComplaint(
  complaintId: string | null,
  options: AssignmentOptions
): Promise<TeamAssignmentResult> {
  try {
    // If team is manually specified, skip team selection
    if (options.preferred_team_id) {
      const team = await ComplaintTeamModel.findById(options.preferred_team_id).lean() as any;
      if (!team) {
        return {
          success: false,
          assignment_method: "manual_team",
          reason: "Preferred team not found",
        };
      }

      // Assign to best agent in the team
      const agent = await findBestAgent(team._id.toString(), options.priority, options);

      if (!agent) {
        return {
          success: false,
          assignment_method: "manual_team",
          reason: "No available agents in team",
        };
      }

      // Only update if complaintId is provided
      if (complaintId) {
        await SupportModel.findByIdAndUpdate(complaintId, {
          complaint_team: team._id,
          assign_to: agent.agent_id,
          status: "inprogress",
        });
      }

      return {
        success: true,
        team_id: team._id.toString(),
        team_name: team.team_name,
        team_code: team.team_code,
        assigned_agent_id: agent.agent_id,
        assigned_agent_name: agent.agent_name,
        assignment_method: "manual_team",
      };
    }

    // Auto-select team based on category
    const team = await findBestTeam(options.category_id, options.priority);

    if (!team) {
      return {
        success: false,
        assignment_method: "auto_team",
        reason: "No suitable team found for this category",
      };
    }

    // Assign to best agent in the team
    const agent = await findBestAgent(team.team_id, options.priority, options);

    if (!agent) {
      // Only update if complaintId is provided
      if (complaintId) {
        await SupportModel.findByIdAndUpdate(complaintId, {
          complaint_team: team.team_id,
          status: "pending", // Still pending agent assignment
        });
      }

      return {
        success: true,
        team_id: team.team_id,
        team_name: team.team_name,
        team_code: team.team_code,
        assignment_method: "auto_team",
        reason: "Team assigned, awaiting agent assignment",
      };
    }

    // Only update if complaintId is provided
    if (complaintId) {
      await SupportModel.findByIdAndUpdate(complaintId, {
        complaint_team: team.team_id,
        assign_to: agent.agent_id,
        status: "inprogress",
      });
    }

    return {
      success: true,
      team_id: team.team_id,
      team_name: team.team_name,
      team_code: team.team_code,
      assigned_agent_id: agent.agent_id,
      assigned_agent_name: agent.agent_name,
      assignment_method: "auto_team",
    };
  } catch (error) {
    console.error("Error in auto-assign complaint:", error);
    return {
      success: false,
      assignment_method: "auto_team",
      reason: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// ═══════════════════════════════════════════════════════════════
// PUBLIC API - GET AVAILABLE AGENTS
// ═══════════════════════════════════════════════════════════════

/**
 * Get available agents in a team, sorted by workload
 */
export async function getAvailableAgents(teamId: string): Promise<AgentWorkload[]> {
  const workloads = await getTeamAgentWorkloads(teamId);

  // Sort by workload score (ascending - least loaded first)
  return workloads.sort((a, b) => a.workload_score - b.workload_score);
}

/**
 * Get all agents who can handle a complaint (across teams)
 */
export async function getAvailableAgentsForComplaint(
  categoryId: string,
  priority: "critical" | "urgent" | "normal"
): Promise<Array<{ team_id: string; team_name: string; agents: AgentWorkload[] }>> {
  const team = await findBestTeam(categoryId, priority);

  if (!team) {
    return [];
  }

  const agents = await getAvailableAgents(team.team_id);

  return [
    {
      team_id: team.team_id,
      team_name: team.team_name,
      agents,
    },
  ];
}
