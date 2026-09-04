/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT SLA DASHBOARD API
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/complaints/sla/dashboard
 * - Get SLA dashboard overview metrics
 * - Returns summary statistics and trends
 *
 * GET /api/admin/complaints/sla/dashboard?start_date=&end_date=
 * - Get SLA compliance metrics for a specific date range
 *
 * GET /api/admin/complaints/sla/dashboard?team_id=
 * - Get SLA metrics filtered by team
 *
 * GET /api/admin/complaints/sla/dashboard?agent_id=
 * - Get SLA metrics filtered by agent
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  calculateSLACompliance,
  getAllSLAMonitoring,
} from "@/features/admin/support/complaint/services/slaService";
import { getEscalatedComplaints } from "@/features/admin/support/complaint/services/escalationService";

// ═══════════════════════════════════════════════════════════════
// GET - Get SLA Dashboard Overview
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
    const startDateStr = searchParams.get("start_date");
    const endDateStr = searchParams.get("end_date");
    const teamId = searchParams.get("team_id");
    const agentId = searchParams.get("agent_id");
    const categoryId = searchParams.get("category_id");
    const view = searchParams.get("view") || "overview"; // overview, compliance, breaches, trends

    // Default date range: last 30 days
    const endDate = endDateStr ? new Date(endDateStr) : new Date();
    const startDate = startDateStr ? new Date(startDateStr) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Get current monitoring status
    const currentStatus = await getAllSLAMonitoring({
      team_id: teamId || undefined,
      agent_id: agentId || undefined,
    });

    // Get compliance metrics for the date range
    const complianceMetrics = await calculateSLACompliance(startDate, endDate, {
      team_id: teamId || undefined,
      agent_id: agentId || undefined,
      category_id: categoryId || undefined,
    });

    // Get escalated complaints
    const escalatedComplaints = await getEscalatedComplaints({
      team_id: teamId || undefined,
      agent_id: agentId || undefined,
    });

    // Calculate summary based on view type
    let response: any = {
      timestamp: new Date(),
      date_range: {
        start: startDate,
        end: endDate,
      },
    };

    if (view === "overview" || view === "all") {
      response = {
        ...response,
        current_status: {
          total_open_complaints: currentStatus.total_complaints,
          on_track: currentStatus.on_track,
          warning: currentStatus.first_warning + currentStatus.second_warning,
          critical: currentStatus.critical_warning,
          breached: currentStatus.breached,
          no_sla: currentStatus.no_sla,
          needs_attention:
            currentStatus.first_warning +
            currentStatus.second_warning +
            currentStatus.critical_warning +
            currentStatus.breached,
        },
        compliance_metrics: {
          total_complaints: complianceMetrics.total_complaints,
          complaints_with_sla: complianceMetrics.complaints_with_sla,
          complaints_within_sla: complianceMetrics.complaints_within_sla,
          complaints_breached_sla: complianceMetrics.complaints_breached_sla,
          compliance_percentage: complianceMetrics.compliance_percentage,
          average_resolution_time_hours: complianceMetrics.average_resolution_time_hours,
        },
        by_priority: complianceMetrics.by_priority,
        active_escalations: escalatedComplaints.length,
        escalation_breakdown: {
          level_1: escalatedComplaints.filter((c: any) => c.escalation_level === 1).length,
          level_2: escalatedComplaints.filter((c: any) => c.escalation_level === 2).length,
          level_3: escalatedComplaints.filter((c: any) => c.escalation_level === 3).length,
        },
      };
    }

    if (view === "compliance" || view === "all") {
      response.compliance_detail = complianceMetrics;
    }

    if (view === "breaches" || view === "all") {
      response.breaches = {
        current_breaches: currentStatus.breached,
        breach_details: currentStatus.details.filter((d) => d.status === "breached").map((d) => ({
          ticket_number: d.ticket_number,
          deadline: d.deadline,
          hours_overdue: d.elapsed_hours && d.total_hours
            ? Math.round((d.elapsed_hours - d.total_hours) * 10) / 10
            : 0,
          priority: d.priority,
          category: d.category,
        })),
      };
    }

    if (view === "trends" || view === "all") {
      // Calculate week-by-week trends
      const weeks = [];
      const weekMs = 7 * 24 * 60 * 60 * 1000;
      let currentDate = new Date(startDate);

      while (currentDate < endDate) {
        const weekStart = new Date(currentDate);
        const weekEnd = new Date(Math.min(currentDate.getTime() + weekMs, endDate.getTime()));

        const weekMetrics = await calculateSLACompliance(weekStart, weekEnd, {
          team_id: teamId || undefined,
          agent_id: agentId || undefined,
          category_id: categoryId || undefined,
        });

        weeks.push({
          week_start: weekStart,
          week_end: weekEnd,
          compliance_percentage: weekMetrics.compliance_percentage,
          total_complaints: weekMetrics.total_complaints,
          breached_count: weekMetrics.complaints_breached_sla,
          avg_resolution_time: weekMetrics.average_resolution_time_hours,
        });

        currentDate = new Date(currentDate.getTime() + weekMs);
      }

      response.trends = {
        weekly_breakdown: weeks,
        trend_direction:
          weeks.length >= 2
            ? weeks[weeks.length - 1].compliance_percentage >= weeks[weeks.length - 2].compliance_percentage
              ? "improving"
              : "declining"
            : "stable",
      };
    }

    return NextResponse.json({
      success: true,
      data: response,
    });
  } catch (error) {
    console.error("Error getting SLA dashboard data:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to get SLA dashboard data",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
