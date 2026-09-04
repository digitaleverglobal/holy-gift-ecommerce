/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT SLA BREACHES API
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/complaints/sla/breaches
 * - Get all complaints with breached SLA
 * - Supports filtering by team, agent, priority, date range
 *
 * GET /api/admin/complaints/sla/breaches?summary=true
 * - Get breach summary statistics only
 */

import { NextRequest, NextResponse } from "next/server";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";

// ═══════════════════════════════════════════════════════════════
// GET - Get SLA Breaches
// ═══════════════════════════════════════════════════════════════

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const teamId = searchParams.get("team_id");
    const agentId = searchParams.get("agent_id");
    const priority = searchParams.get("priority");
    const startDate = searchParams.get("start_date");
    const endDate = searchParams.get("end_date");
    const summaryOnly = searchParams.get("summary") === "true";
    const limit = parseInt(searchParams.get("limit") || "100");
    const offset = parseInt(searchParams.get("offset") || "0");

    const now = new Date();

    // Build match filter
    const matchFilter: any = {
      ticket_type: "complaint",
      sla_deadline: { $lt: now },
      status: { $in: ["pending", "inprogress"] },
    };

    if (teamId) {
      matchFilter.complaint_team = teamId;
    }

    if (agentId) {
      matchFilter.assign_to = agentId;
    }

    if (priority) {
      matchFilter.priority = priority;
    }

    // Add date range filter if provided
    if (startDate || endDate) {
      matchFilter.sla_deadline = {};
      if (startDate) {
        matchFilter.sla_deadline.$gte = new Date(startDate);
      }
      if (endDate) {
        matchFilter.sla_deadline.$lte = new Date(endDate);
      }
    }

    // Get summary statistics
    const summaryStats = await SupportModel.aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: null,
          total_breaches: { $sum: 1 },
          critical_breaches: {
            $sum: { $cond: [{ $eq: ["$priority", "high"] }, 1, 0] },
          },
          urgent_breaches: {
            $sum: { $cond: [{ $eq: ["$priority", "medium"] }, 1, 0] },
          },
          normal_breaches: {
            $sum: { $cond: [{ $eq: ["$priority", "low"] }, 1, 0] },
          },
        },
      },
    ]);

    const summary = {
      total_breaches: summaryStats[0]?.total_breaches || 0,
      by_priority: {
        critical: summaryStats[0]?.critical_breaches || 0,
        urgent: summaryStats[0]?.urgent_breaches || 0,
        normal: summaryStats[0]?.normal_breaches || 0,
      },
    };

    // If summary only, return just the summary
    if (summaryOnly) {
      return NextResponse.json({
        success: true,
        data: {
          timestamp: now,
          summary,
        },
      });
    }

    // Get detailed breaches with pagination
    const breaches = await SupportModel.find(matchFilter)
      .populate("support_category", "category_name")
      .populate("complaint_team", "team_name team_code")
      .populate("assign_to", "name email role")
      .sort({ sla_deadline: -1 })
      .limit(limit)
      .skip(offset)
      .lean();

    // Calculate breach details
    const breachDetails = breaches.map((complaint: any) => {
      const deadline = new Date(complaint.sla_deadline as Date);
      const hoursOverdue = (now.getTime() - deadline.getTime()) / (60 * 60 * 1000);

      return {
        complaint_id: complaint._id.toString(),
        ticket_number: complaint.ticket_number,
        customer_name: complaint.customer_name,
        customer_number: complaint.customer_number,
        priority: complaint.priority,
        category: (complaint.support_category as any)?.category_name || "Unknown",
        team: (complaint.complaint_team as any)?.team_name || "Unassigned",
        assigned_to: (complaint.assign_to as any)?.name || "Unassigned",
        assigned_to_id: (complaint.assign_to as any)?._id?.toString(),
        sla_deadline: deadline,
        breach_time: now,
        hours_overdue: Math.round(hoursOverdue * 10) / 10,
        days_overdue: Math.round((hoursOverdue / 24) * 10) / 10,
        status: complaint.status,
        escalation_level: complaint.escalation_level || 0,
        created_at: complaint.created_at,
      };
    });

    return NextResponse.json({
      success: true,
      data: {
        timestamp: now,
        summary,
        breaches: breachDetails,
        pagination: {
          limit,
          offset,
          has_more: breaches.length === limit,
        },
      },
    });
  } catch (error) {
    console.error("Error getting SLA breaches:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to get SLA breaches",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
