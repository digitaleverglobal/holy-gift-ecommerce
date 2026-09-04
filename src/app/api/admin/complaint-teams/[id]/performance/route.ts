import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { ComplaintTeamModel } from "@/features/admin/support/complaintTeam/schema/complaintTeam.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import mongoose from "mongoose";

// ═══════════════════════════════════════════════════════════════
// TEAM PERFORMANCE METRICS API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/admin/complaint-teams/[id]/performance
 *
 * Query params:
 * - period: Time period for metrics (default: 30days)
 *   Options: 7days, 30days, 90days, all
 *
 * Returns comprehensive team performance metrics
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid team ID format");
    }

    await connectToDatabase();

    // Find team
    const team = await ComplaintTeamModel.findById(id)
      .populate("team_leader")
      .populate("team_members.agent")
      .lean() as any;

    if (!team) {
      throw new NotFoundError("Team not found");
    }

    // Get period from query params
    const searchParams = request.nextUrl.searchParams;
    const period = searchParams.get("period") || "30days";

    // Calculate date range
    const now = new Date();
    let startDate: Date;

    switch (period) {
      case "7days":
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case "30days":
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case "90days":
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case "all":
        startDate = new Date(0); // Beginning of time
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Get team member IDs
    const teamMembers = team.team_members || [];
    const memberIds = teamMembers
      .filter((m: any) => m.active)
      .map((m: any) => m.agent?._id || m.agent);

    // Aggregate complaint metrics for the team
    const metricsAggregation = await SupportModel.aggregate([
      {
        $match: {
          ticket_type: "complaint",
          complaint_team: new mongoose.Types.ObjectId(id),
          created_at: { $gte: startDate },
        },
      },
      {
        $facet: {
          // Total complaints
          total: [
            {
              $count: "count",
            },
          ],
          // By status
          byStatus: [
            {
              $group: {
                _id: "$status",
                count: { $sum: 1 },
              },
            },
          ],
          // By priority
          byPriority: [
            {
              $group: {
                _id: "$priority",
                count: { $sum: 1 },
              },
            },
          ],
          // SLA metrics
          slaMet: [
            {
              $match: {
                status: { $in: ["resolved", "closed"] },
                sla_breach_at: { $exists: false },
              },
            },
            {
              $count: "count",
            },
          ],
          slaBreached: [
            {
              $match: {
                sla_breach_at: { $exists: true },
              },
            },
            {
              $count: "count",
            },
          ],
          // Escalated complaints
          escalated: [
            {
              $match: {
                escalation_level: { $gt: 0 },
              },
            },
            {
              $count: "count",
            },
          ],
          // Resolution time (in hours)
          avgResolutionTime: [
            {
              $match: {
                status: { $in: ["resolved", "closed"] },
                resolution_started_at: { $exists: true },
                resolved_at: { $exists: true },
              },
            },
            {
              $project: {
                resolution_hours: {
                  $divide: [
                    {
                      $subtract: ["$resolved_at", "$resolution_started_at"],
                    },
                    3600000, // Convert ms to hours
                  ],
                },
              },
            },
            {
              $group: {
                _id: null,
                avg_hours: { $avg: "$resolution_hours" },
                min_hours: { $min: "$resolution_hours" },
                max_hours: { $max: "$resolution_hours" },
              },
            },
          ],
          // Currently open
          openComplaints: [
            {
              $match: {
                status: { $in: ["pending", "inprogress"] },
              },
            },
            {
              $count: "count",
            },
          ],
          // SLA at risk (breach in next 4 hours)
          slaAtRisk: [
            {
              $match: {
                status: { $in: ["pending", "inprogress"] },
                sla_deadline: {
                  $lte: new Date(now.getTime() + 4 * 60 * 60 * 1000),
                  $gte: now,
                },
              },
            },
            {
              $count: "count",
            },
          ],
        },
      },
    ]);

    const metrics = metricsAggregation[0];

    // Extract metrics from aggregation result
    const totalComplaints = metrics.total[0]?.count || 0;
    const slaMet = metrics.slaMet[0]?.count || 0;
    const slaBreached = metrics.slaBreached[0]?.count || 0;
    const escalated = metrics.escalated[0]?.count || 0;
    const openComplaints = metrics.openComplaints[0]?.count || 0;
    const slaAtRisk = metrics.slaAtRisk[0]?.count || 0;

    // Calculate SLA compliance rate
    const totalClosed = slaMet + slaBreached;
    const slaComplianceRate = totalClosed > 0 ? (slaMet / totalClosed) * 100 : 100;

    // Resolution time metrics
    const resolutionTime = metrics.avgResolutionTime[0] || {
      avg_hours: 0,
      min_hours: 0,
      max_hours: 0,
    };

    // Build status breakdown
    const statusBreakdown = {
      pending: 0,
      inprogress: 0,
      resolved: 0,
      closed: 0,
    };
    for (const item of metrics.byStatus) {
      (statusBreakdown as any)[item._id] = item.count;
    }

    // Build priority breakdown
    const priorityBreakdown = {
      low: 0,
      medium: 0,
      high: 0,
    };
    for (const item of metrics.byPriority) {
      (priorityBreakdown as any)[item._id] = item.count;
    }

    // Get individual agent performance
    const agentPerformance = await SupportModel.aggregate([
      {
        $match: {
          ticket_type: "complaint",
          complaint_team: new mongoose.Types.ObjectId(id),
          assign_to: { $in: memberIds },
          created_at: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: "$assign_to",
          total_assigned: { $sum: 1 },
          resolved: {
            $sum: {
              $cond: [
                { $in: ["$status", ["resolved", "closed"]] },
                1,
                0,
              ],
            },
          },
          escalated: {
            $sum: {
              $cond: [{ $gt: ["$escalation_level", 0] }, 1, 0],
            },
          },
          sla_breached: {
            $sum: {
              $cond: [{ $ifNull: ["$sla_breach_at", false] }, 1, 0],
            },
          },
        },
      },
      {
        $lookup: {
          from: "admins",
          localField: "_id",
          foreignField: "_id",
          as: "agent",
        },
      },
      {
        $unwind: "$agent",
      },
      {
        $project: {
          agent_id: "$_id",
          agent_name: "$agent.name",
          agent_email: "$agent.email",
          total_assigned: 1,
          resolved: 1,
          escalated: 1,
          sla_breached: 1,
          resolution_rate: {
            $cond: [
              { $eq: ["$total_assigned", 0] },
              0,
              {
                $multiply: [
                  { $divide: ["$resolved", "$total_assigned"] },
                  100,
                ],
              },
            ],
          },
        },
      },
    ]);

    return createSuccessResponse({
      message: "Team performance metrics retrieved successfully",
      performance: {
        team_id: id,
        team_name: team.team_name || "Unknown",
        team_code: team.team_code || "",
        period,
        period_start: startDate,
        period_end: now,

        // Summary metrics
        summary: {
          total_complaints: totalComplaints,
          open_complaints: openComplaints,
          resolved_complaints: statusBreakdown.resolved + statusBreakdown.closed,
          escalated_complaints: escalated,
          sla_compliance_rate: Math.round(slaComplianceRate * 10) / 10,
        },

        // SLA metrics
        sla: {
          met: slaMet,
          breached: slaBreached,
          at_risk: slaAtRisk,
          compliance_rate: Math.round(slaComplianceRate * 10) / 10,
        },

        // Resolution time
        resolution_time: {
          average_hours: Math.round(resolutionTime.avg_hours * 10) / 10,
          min_hours: Math.round(resolutionTime.min_hours * 10) / 10,
          max_hours: Math.round(resolutionTime.max_hours * 10) / 10,
        },

        // Breakdowns
        breakdown: {
          by_status: statusBreakdown,
          by_priority: priorityBreakdown,
        },

        // Agent performance
        agent_performance: agentPerformance,

        // Team info
        team_info: {
          leader: {
            id: team.team_leader?._id?.toString() || team.team_leader?.toString() || "",
            name: team.team_leader?.name || "Unknown",
            email: team.team_leader?.email || "",
          },
          active_members_count: (team.team_members || []).filter(
            (m: any) => m.active
          ).length,
        },
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
