/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT DASHBOARD ANALYTICS SERVICE
 * ═══════════════════════════════════════════════════════════════
 *
 * This service handles:
 * 1. Dashboard overview metrics (counts, trends, KPIs)
 * 2. Performance metrics (team, agent, SLA)
 * 3. Report generation
 * 4. Time-series data for charts
 */

import { SupportModel } from "../../support/schema/support.schema";
import { ComplaintTeamModel } from "../../complaintTeam/schema/complaintTeam.schema";
import { CustomerModel } from "../../../customer/schema/customerSchema";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface DashboardOverview {
  period: {
    start: Date;
    end: Date;
    previous_start: Date;
    previous_end: Date;
  };
  summary: {
    total_complaints: number;
    total_fcr: number;
    open_complaints: number;
    resolved_complaints: number;
    escalated_complaints: number;
    sla_breached: number;
    resolution_rate: number;
    avg_resolution_time_hours: number;
    sla_compliance_rate: number;
  };
  trends: {
    complaints_change: number;
    complaints_change_percent: number;
    resolution_rate_change: number;
    avg_time_change: number;
    sla_compliance_change: number;
  };
  by_status: Array<{
    status: string;
    count: number;
    percentage: number;
  }>;
  by_priority: Array<{
    priority: string;
    count: number;
    percentage: number;
  }>;
  by_category: Array<{
    category_id: string;
    category_name: string;
    count: number;
    percentage: number;
  }>;
  by_team: Array<{
    team_id: string;
    team_name: string;
    open_tickets: number;
    resolved_tickets: number;
    avg_resolution_time: number;
    sla_compliance: number;
  }>;
  recent_activity: Array<{
    ticket_number: string;
    ticket_type: "fcr" | "complaint";
    status: string;
    priority: string;
    customer_name: string;
    created_at: Date;
    updated_at?: Date;
  }>;
  top_customers: Array<{
    phone: string;
    name: string;
    complaint_count: number;
    risk_score: number;
    vip_customer: boolean;
  }>;
}

export interface TeamPerformanceMetrics {
  team_id: string;
  team_name: string;
  team_code: string;
  specialization: string;
  leader: {
    id: string;
    name: string;
  };
  members_count: number;
  period: {
    start: Date;
    end: Date;
  };
  ticket_stats: {
    total_assigned: number;
    open_tickets: number;
    resolved_tickets: number;
    escalated_tickets: number;
    resolution_rate: number;
  };
  sla_metrics: {
    total_with_sla: number;
    within_sla: number;
    breached_sla: number;
    compliance_rate: number;
    avg_resolution_time_hours: number;
  };
  fcr_metrics: {
    total_fcr: number;
    resolved_fcr: number;
    fcr_rate: number;
    avg_fcr_time_minutes: number;
  };
  workload_metrics: {
    current_workload: number;
    avg_tickets_per_agent: number;
    busiest_agent: {
      id: string;
      name: string;
      open_tickets: number;
    };
    available_agents: number;
  };
  trends: {
    vs_previous_period: {
      resolution_rate_change: number;
      sla_compliance_change: number;
      avg_time_change: number;
      volume_change: number;
    };
  };
}

export interface AgentPerformanceMetrics {
  agent_id: string;
  agent_name: string;
  email: string;
  teams: Array<{
    team_id: string;
    team_name: string;
    role: "leader" | "member";
  }>;
  period: {
    start: Date;
    end: Date;
  };
  ticket_stats: {
    total_assigned: number;
    open_tickets: number;
    resolved_tickets: number;
    escalated_tickets: number;
    resolution_rate: number;
  };
  sla_metrics: {
    total_with_sla: number;
    within_sla: number;
    breached_sla: number;
    compliance_rate: number;
    avg_resolution_time_hours: number;
  };
  fcr_metrics: {
    total_fcr: number;
    resolved_fcr: number;
    fcr_rate: number;
    avg_fcr_time_minutes: number;
  };
  customer_satisfaction: {
    total_feedback: number;
    positive_feedback: number;
    satisfaction_rate: number;
    avg_rating: number;
  };
  activity_metrics: {
    avg_first_response_time_minutes: number;
    avg_handling_time_minutes: number;
    tickets_per_day: number;
  };
  recent_resolutions: Array<{
    ticket_number: string;
    ticket_type: "fcr" | "complaint";
    category: string;
    resolved_at: Date;
    resolution_time_hours: number;
    sla_met: boolean;
    customer_satisfied?: boolean;
  }>;
}

export interface SLAReport {
  period: {
    start: Date;
    end: Date;
  };
  summary: {
    total_complaints: number;
    complaints_with_sla: number;
    coverage_rate: number;
    complaints_within_sla: number;
    complaints_breached_sla: number;
    overall_compliance_rate: number;
  };
  by_priority: Array<{
    priority: string;
    total: number;
    within_sla: number;
    breached_sla: number;
    compliance_rate: number;
    avg_resolution_time_hours: number;
  }>;
  by_category: Array<{
    category_id: string;
    category_name: string;
    total: number;
    within_sla: number;
    breached_sla: number;
    compliance_rate: number;
    avg_resolution_time_hours: number;
  }>;
  by_team: Array<{
    team_id: string;
    team_name: string;
    total: number;
    within_sla: number;
    breached_sla: number;
    compliance_rate: number;
    avg_resolution_time_hours: number;
  }>;
  breaches_detail: Array<{
    ticket_number: string;
    priority: string;
    category: string;
    team: string;
    assigned_to: string;
    deadline: Date;
    resolved_at?: Date;
    breach_hours: number;
    escalation_level: number;
  }>;
  warnings_summary: {
    first_warnings_sent: number;
    second_warnings_sent: number;
    critical_warnings_sent: number;
    total_warnings: number;
  };
}

export interface EscalationReport {
  period: {
    start: Date;
    end: Date;
  };
  summary: {
    total_escalated: number;
    escalation_rate: number;
    by_level: {
      level_1: number;
      level_2: number;
      level_3: number;
    };
    resolved_at_level: {
      resolved_at_level_1: number;
      resolved_at_level_2: number;
      resolved_at_level_3: number;
      escalated_to_level_3: number;
    };
  };
  by_team: Array<{
    team_id: string;
    team_name: string;
    total_escalated: number;
    escalation_rate: number;
    avg_level: number;
  }>;
  by_category: Array<{
    category_id: string;
    category_name: string;
    total_escalated: number;
    escalation_rate: number;
  }>;
  by_priority: Array<{
    priority: string;
    total_escalated: number;
    escalation_rate: number;
  }>;
  escalation_timeline: Array<{
    date: string;
    escalated_count: number;
    resolved_count: number;
  }>;
  top_escalation_reasons: Array<{
    reason: string;
    count: number;
    percentage: number;
  }>;
  currently_escalated: Array<{
    ticket_number: string;
    level: number;
    priority: string;
    category: string;
    team: string;
    assigned_to: string;
    days_at_level: number;
  }>;
}

export interface TimeSeriesDataPoint {
  date: string;
  value: number;
  label?: string;
}

// ═══════════════════════════════════════════════════════════════
// DATE RANGE UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Get date range for a given period type
 */
export function getDateRange(
  period: "today" | "yesterday" | "last_7_days" | "last_30_days" | "this_month" | "last_month" | "this_year" | "custom",
  customStart?: Date,
  customEnd?: Date
): { start: Date; end: Date; previous_start: Date; previous_end: Date } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let start: Date;
  let end: Date;
  let previousStart: Date;
  let previousEnd: Date;

  switch (period) {
    case "today":
      start = today;
      end = now;
      previousStart = new Date(today);
      previousStart.setDate(previousStart.getDate() - 1);
      previousEnd = new Date(today);
      previousEnd.setMilliseconds(previousEnd.getMilliseconds() - 1);
      break;

    case "yesterday":
      end = new Date(today);
      end.setMilliseconds(end.getMilliseconds() - 1);
      start = new Date(end);
      start.setDate(start.getDate() - 1);
      previousStart = new Date(start);
      previousStart.setDate(previousStart.getDate() - 1);
      previousEnd = start;
      previousEnd.setMilliseconds(previousEnd.getMilliseconds() - 1);
      break;

    case "last_7_days":
      end = now;
      start = new Date(today);
      start.setDate(start.getDate() - 7);
      previousStart = new Date(start);
      previousStart.setDate(previousStart.getDate() - 7);
      previousEnd = new Date(start);
      previousEnd.setMilliseconds(previousEnd.getMilliseconds() - 1);
      break;

    case "last_30_days":
      end = now;
      start = new Date(today);
      start.setDate(start.getDate() - 30);
      previousStart = new Date(start);
      previousStart.setDate(previousStart.getDate() - 30);
      previousEnd = new Date(start);
      previousEnd.setMilliseconds(previousEnd.getMilliseconds() - 1);
      break;

    case "this_month":
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = now;
      previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      previousEnd = new Date(now.getFullYear(), now.getMonth(), 1);
      previousEnd.setMilliseconds(previousEnd.getMilliseconds() - 1);
      break;

    case "last_month":
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 1);
      end.setMilliseconds(end.getMilliseconds() - 1);
      previousStart = new Date(now.getFullYear(), now.getMonth() - 2, 1);
      previousEnd = start;
      previousEnd.setMilliseconds(previousEnd.getMilliseconds() - 1);
      break;

    case "this_year":
      start = new Date(now.getFullYear(), 0, 1);
      end = now;
      previousStart = new Date(now.getFullYear() - 1, 0, 1);
      previousEnd = new Date(now.getFullYear(), 0, 1);
      previousEnd.setMilliseconds(previousEnd.getMilliseconds() - 1);
      break;

    case "custom":
      if (!customStart || !customEnd) {
        throw new Error("Custom period requires customStart and customEnd");
      }
      start = customStart;
      end = customEnd;
      const periodLength = end.getTime() - start.getTime();
      previousStart = new Date(start.getTime() - periodLength);
      previousEnd = start;
      previousEnd.setMilliseconds(previousEnd.getMilliseconds() - 1);
      break;

    default:
      throw new Error(`Invalid period: ${period}`);
  }

  return { start, end, previous_start: previousStart, previous_end: previousEnd };
}

// ═══════════════════════════════════════════════════════════════
// DASHBOARD OVERVIEW
// ═══════════════════════════════════════════════════════════════

/**
 * Get dashboard overview with summary metrics and trends
 */
export async function getDashboardOverview(
  period: "today" | "yesterday" | "last_7_days" | "last_30_days" | "this_month" | "last_month" | "this_year" | "custom" = "last_30_days",
  filters?: {
    team_id?: string;
    agent_id?: string;
    category_id?: string;
  },
  customStart?: Date,
  customEnd?: Date
): Promise<DashboardOverview> {
  try {
    const { start, end, previous_start, previous_end } = getDateRange(period, customStart, customEnd);

    // Build base match filter
    const baseFilter: any = {
      created_at: { $gte: start, $lte: end },
    };

    const previousFilter: any = {
      created_at: { $gte: previous_start, $lte: previous_end },
    };

    if (filters?.team_id) {
      baseFilter.complaint_team = filters.team_id;
      previousFilter.complaint_team = filters.team_id;
    }

    if (filters?.agent_id) {
      baseFilter.assign_to = filters.agent_id;
      previousFilter.assign_to = filters.agent_id;
    }

    if (filters?.category_id) {
      baseFilter.support_category = filters.category_id;
      previousFilter.support_category = filters.category_id;
    }

    // Get tickets for current and previous period
    const currentTickets = await SupportModel.find(baseFilter)
      .populate("support_category")
      .populate("complaint_team")
      .lean();

    const previousTickets = await SupportModel.find(previousFilter).lean();

    // Calculate summary metrics
    const totalComplaints = currentTickets.filter((t: any) => t.ticket_type === "complaint").length;
    const totalFCR = currentTickets.filter((t: any) => t.ticket_type === "fcr").length;
    const openComplaints = currentTickets.filter((t: any) =>
      ["pending", "inprogress"].includes(t.status)
    ).length;
    const resolvedComplaints = currentTickets.filter((t: any) =>
      ["resolved", "closed"].includes(t.status)
    ).length;
    const escalatedComplaints = currentTickets.filter((t: any) =>
      t.escalation_level && t.escalation_level > 0
    ).length;

    // Calculate SLA breaches
    const slaBreached = currentTickets.filter((t: any) => t.sla_breach_at).length;

    // Calculate resolution rate
    const resolutionRate = currentTickets.length > 0
      ? Math.round((resolvedComplaints / currentTickets.length) * 100)
      : 0;

    // Calculate average resolution time
    const resolvedWithTime = currentTickets.filter((t: any) =>
      ["resolved", "closed"].includes(t.status) &&
      (t.fcr_resolved_at || t.resolved_at || t.updated_at)
    );

    const avgResolutionTime = resolvedWithTime.length > 0
      ? resolvedWithTime.reduce((sum: number, t: any) => {
          const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
          const hours = (resolvedAt.getTime() - (t.created_at as Date).getTime()) / (60 * 60 * 1000);
          return sum + hours;
        }, 0) / resolvedWithTime.length
      : 0;

    // Calculate SLA compliance rate
    const withSLA = currentTickets.filter((t: any) => t.sla_deadline);
    const withinSLA = withSLA.filter((t: any) => {
      const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
      return resolvedAt && resolvedAt <= t.sla_deadline;
    }).length;

    const slaComplianceRate = withSLA.length > 0
      ? Math.round((withinSLA / withSLA.length) * 100)
      : 0;

    // Calculate previous period metrics for trends
    const previousTotalComplaints = previousTickets.length;
    const previousResolved = previousTickets.filter((t: any) =>
      ["resolved", "closed"].includes(t.status)
    ).length;
    const previousResolutionRate = previousTickets.length > 0
      ? (previousResolved / previousTickets.length) * 100
      : 0;

    const previousResolvedWithTime = previousTickets.filter((t: any) =>
      ["resolved", "closed"].includes(t.status) &&
      (t.fcr_resolved_at || t.resolved_at || t.updated_at)
    );
    const previousAvgTime = previousResolvedWithTime.length > 0
      ? previousResolvedWithTime.reduce((sum: number, t: any) => {
          const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
          const hours = (resolvedAt.getTime() - (t.created_at as Date).getTime()) / (60 * 60 * 1000);
          return sum + hours;
        }, 0) / previousResolvedWithTime.length
      : 0;

    const previousWithSLA = previousTickets.filter((t: any) => t.sla_deadline);
    const previousWithinSLA = previousWithSLA.filter((t: any) => {
      const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
      return resolvedAt && resolvedAt <= t.sla_deadline;
    }).length;
    const previousSLACompliance = previousWithSLA.length > 0
      ? (previousWithinSLA / previousWithSLA.length) * 100
      : 0;

    // Calculate trends
    const complaintsChange = totalComplaints - previousTotalComplaints;
    const complaintsChangePercent = previousTotalComplaints > 0
      ? Math.round(((complaintsChange / previousTotalComplaints) * 100))
      : 0;
    const resolutionRateChange = resolutionRate - previousResolutionRate;
    const avgTimeChange = avgResolutionTime - previousAvgTime;
    const slaComplianceChange = slaComplianceRate - previousSLACompliance;

    // Calculate breakdown by status
    const statusCounts = new Map<string, number>();
    currentTickets.forEach((t: any) => {
      statusCounts.set(t.status, (statusCounts.get(t.status) || 0) + 1);
    });

    const byStatus = Array.from(statusCounts.entries()).map(([status, count]) => ({
      status,
      count,
      percentage: Math.round((count / currentTickets.length) * 100),
    }));

    // Calculate breakdown by priority (using sla_priority for SLA-based breakdown)
    const priorityCounts = new Map<string, number>();
    currentTickets.forEach((t: any) => {
      // Use sla_priority field (critical, urgent, normal) instead of priority field (high, medium, low)
      const slaPriority = t.sla_priority || "normal";
      priorityCounts.set(slaPriority, (priorityCounts.get(slaPriority) || 0) + 1);
    });

    const byPriority = Array.from(priorityCounts.entries()).map(([priority, count]) => ({
      priority,
      count,
      percentage: currentTickets.length > 0 ? Math.round((count / currentTickets.length) * 100) : 0,
    }));

    // Calculate breakdown by category
    const categoryCounts = new Map<string, { name: string; count: number }>();
    currentTickets.forEach((t: any) => {
      const catId = (t.support_category as any)?._id?.toString() || "unknown";
      const catName = (t.support_category as any)?.category_name || "Unknown";
      const existing = categoryCounts.get(catId);
      if (existing) {
        existing.count++;
      } else {
        categoryCounts.set(catId, { name: catName, count: 1 });
      }
    });

    const byCategory = Array.from(categoryCounts.entries()).map(([catId, data]) => ({
      category_id: catId,
      category_name: data.name,
      count: data.count,
      percentage: Math.round((data.count / currentTickets.length) * 100),
    }));

    // Calculate by team
    const teamMap = new Map<string, {
      team_name: string;
      open: number;
      resolved: number;
      times: number[];
      sla_met: number;
      sla_total: number;
    }>();

    for (const ticket of currentTickets as any[]) {
      const teamId = (ticket.complaint_team as any)?._id?.toString();
      if (!teamId) continue;

      const teamName = (ticket.complaint_team as any)?.team_name || "Unknown";
      const existing = teamMap.get(teamId);

      if (!existing) {
        teamMap.set(teamId, {
          team_name: teamName,
          open: 0,
          resolved: 0,
          times: [],
          sla_met: 0,
          sla_total: 0,
        });
      }

      const team = teamMap.get(teamId)!;

      if (["pending", "inprogress"].includes(ticket.status)) {
        team.open++;
      } else if (["resolved", "closed"].includes(ticket.status)) {
        team.resolved++;
        const resolvedAt = ticket.fcr_resolved_at || ticket.resolved_at || ticket.updated_at;
        if (resolvedAt) {
          const hours = (resolvedAt.getTime() - ticket.created_at.getTime()) / (60 * 60 * 1000);
          team.times.push(hours);
        }
      }

      if (ticket.sla_deadline) {
        team.sla_total++;
        const resolvedAt = ticket.fcr_resolved_at || ticket.resolved_at || ticket.updated_at;
        if (resolvedAt && resolvedAt <= ticket.sla_deadline) {
          team.sla_met++;
        }
      }
    }

    const byTeam = Array.from(teamMap.entries()).map(([teamId, data]) => ({
      team_id: teamId,
      team_name: data.team_name,
      open_tickets: data.open,
      resolved_tickets: data.resolved,
      avg_resolution_time: data.times.length > 0
        ? Math.round((data.times.reduce((a: number, b: number) => a + b, 0) / data.times.length) * 10) / 10
        : 0,
      sla_compliance: data.sla_total > 0
        ? Math.round((data.sla_met / data.sla_total) * 100)
        : 0,
    }));

    // Get recent activity (last 10 tickets)
    const recentActivity = await SupportModel.find()
      .populate("support_category")
      .sort({ created_at: -1 })
      .limit(10)
      .lean();

    const recentActivityFormatted = recentActivity.map((t: any) => ({
      ticket_number: t.ticket_number,
      ticket_type: t.ticket_type,
      status: t.status,
      priority: t.priority,
      customer_name: t.customer_name || "Unknown",
      created_at: t.created_at,
      updated_at: t.updated_at,
    }));

    // Get top customers by complaint count
    const topCustomers = await CustomerModel.find()
      .sort({ "complaint_stats.total_complaints": -1 })
      .limit(10)
      .lean();

    const topCustomersFormatted = topCustomers.map((c: any) => ({
      phone: c.phone,
      name: c.name || "Unknown",
      complaint_count: c.complaint_stats?.total_complaints || 0,
      risk_score: c.risk_score || 0,
      vip_customer: c.vip_customer || false,
    }));

    return {
      period: { start, end, previous_start, previous_end },
      summary: {
        total_complaints: totalComplaints,
        total_fcr: totalFCR,
        open_complaints: openComplaints,
        resolved_complaints: resolvedComplaints,
        escalated_complaints: escalatedComplaints,
        sla_breached: slaBreached,
        resolution_rate: resolutionRate,
        avg_resolution_time_hours: Math.round(avgResolutionTime * 10) / 10,
        sla_compliance_rate: slaComplianceRate,
      },
      trends: {
        complaints_change: complaintsChange,
        complaints_change_percent: complaintsChangePercent,
        resolution_rate_change: Math.round(resolutionRateChange * 10) / 10,
        avg_time_change: Math.round(avgTimeChange * 10) / 10,
        sla_compliance_change: Math.round(slaComplianceChange * 10) / 10,
      },
      by_status: byStatus,
      by_priority: byPriority,
      by_category: byCategory,
      by_team: byTeam,
      recent_activity: recentActivityFormatted,
      top_customers: topCustomersFormatted,
    };
  } catch (error) {
    console.error("Error getting dashboard overview:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════
// TEAM PERFORMANCE METRICS
// ═══════════════════════════════════════════════════════════════

/**
 * Get performance metrics for a specific team
 */
export async function getTeamPerformance(
  teamId: string,
  period: "today" | "yesterday" | "last_7_days" | "last_30_days" | "this_month" | "last_month" | "custom" = "last_30_days",
  customStart?: Date,
  customEnd?: Date
): Promise<TeamPerformanceMetrics | null> {
  try {
    const team = await ComplaintTeamModel.findById(teamId)
      .populate("team_leader")
      .populate("team_members.agent")
      .lean();

    if (!team) {
      return null;
    }

    const { start, end, previous_start, previous_end } = getDateRange(period, customStart, customEnd);

    // Get tickets for current and previous period
    const currentTickets = await SupportModel.find({
      complaint_team: teamId,
      created_at: { $gte: start, $lte: end },
    }).lean();

    const previousTickets = await SupportModel.find({
      complaint_team: teamId,
      created_at: { $gte: previous_start, $lte: previous_end },
    }).lean();

    // Calculate ticket stats
    const totalAssigned = currentTickets.length;
    const openTickets = currentTickets.filter((t: any) =>
      ["pending", "inprogress"].includes(t.status)
    ).length;
    const resolvedTickets = currentTickets.filter((t: any) =>
      ["resolved", "closed"].includes(t.status)
    ).length;
    const escalatedTickets = currentTickets.filter((t: any) =>
      t.escalation_level && t.escalation_level > 0
    ).length;
    const resolutionRate = totalAssigned > 0
      ? Math.round((resolvedTickets / totalAssigned) * 100)
      : 0;

    // Calculate SLA metrics
    const withSLA = currentTickets.filter((t: any) => t.sla_deadline);
    const withinSLA = withSLA.filter((t: any) => {
      const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
      return resolvedAt && resolvedAt <= t.sla_deadline;
    });
    const breachedSLA = withSLA.filter((t: any) => {
      const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
      return !resolvedAt || resolvedAt > t.sla_deadline;
    });

    const resolutionTimes = withSLA.map((t: any) => {
      const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
      return resolvedAt ? (resolvedAt.getTime() - (t.created_at as Date).getTime()) / (60 * 60 * 1000) : 0;
    }).filter((t: number) => t > 0);

    const avgResolutionTime = resolutionTimes.length > 0
      ? Math.round((resolutionTimes.reduce((a: number, b: number) => a + b, 0) / resolutionTimes.length) * 10) / 10
      : 0;

    const slaComplianceRate = withSLA.length > 0
      ? Math.round((withinSLA.length / withSLA.length) * 100)
      : 0;

    // Calculate FCR metrics
    const fcrTickets = currentTickets.filter((t: any) => t.ticket_type === "fcr");
    const resolvedFCR = fcrTickets.filter((t: any) =>
      ["resolved", "closed"].includes(t.status) && t.fcr_resolved_at
    );

    const fcrTimes = resolvedFCR.map((t: any) =>
      (t.fcr_resolved_at.getTime() - t.created_at.getTime()) / (60 * 1000)
    );
    const avgFCRTime = fcrTimes.length > 0
      ? Math.round((fcrTimes.reduce((a: number, b: number) => a + b, 0) / fcrTimes.length))
      : 0;

    const fcrRate = fcrTickets.length > 0
      ? Math.round((resolvedFCR.length / fcrTickets.length) * 100)
      : 0;

    // Calculate workload metrics
    const currentWorkload = currentTickets.filter((t: any) =>
      ["pending", "inprogress"].includes(t.status)
    ).length;
    const membersCount = (team as any).team_members?.length || 1;
    const avgTicketsPerAgent = Math.round((currentWorkload / membersCount) * 10) / 10;

    // Find busiest agent
    const agentWorkload = new Map<string, number>();
    currentTickets.forEach((t: any) => {
      if (t.assign_to && ["pending", "inprogress"].includes(t.status)) {
        agentWorkload.set(t.assign_to.toString(), (agentWorkload.get(t.assign_to.toString()) || 0) + 1);
      }
    });

    let busiestAgent = { id: "", name: "None", open_tickets: 0 };
    for (const [agentId, count] of agentWorkload.entries()) {
      if (count > busiestAgent.open_tickets) {
        busiestAgent = { id: agentId, name: `Agent ${agentId.slice(-6)}`, open_tickets: count };
      }
    }

    const availableAgents = membersCount - agentWorkload.size;

    // Calculate previous period metrics for trends
    const previousResolved = previousTickets.filter((t: any) =>
      ["resolved", "closed"].includes(t.status)
    ).length;
    const previousResolutionRate = previousTickets.length > 0
      ? (previousResolved / previousTickets.length) * 100
      : 0;

    const previousWithSLA = previousTickets.filter((t: any) => t.sla_deadline);
    const previousWithinSLA = previousWithSLA.filter((t: any) => {
      const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
      return resolvedAt && resolvedAt <= t.sla_deadline;
    });
    const previousSLACompliance = previousWithSLA.length > 0
      ? (previousWithinSLA.length / previousWithSLA.length) * 100
      : 0;

    const previousResolutionTimes = previousWithSLA.map((t: any) => {
      const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
      return resolvedAt ? (resolvedAt.getTime() - (t.created_at as Date).getTime()) / (60 * 60 * 1000) : 0;
    }).filter((t: number) => t > 0);
    const previousAvgTime = previousResolutionTimes.length > 0
      ? previousResolutionTimes.reduce((a: number, b: number) => a + b, 0) / previousResolutionTimes.length
      : 0;

    return {
      team_id: (team as any)._id.toString(),
      team_name: (team as any).team_name,
      team_code: (team as any).team_code,
      specialization: (team as any).team_specialization,
      leader: {
        id: (team as any).team_leader?._id?.toString() || "",
        name: (team as any).team_leader?.name || "Not assigned",
      },
      members_count: membersCount,
      period: { start, end },
      ticket_stats: {
        total: totalAssigned,
        open_tickets: openTickets,
        resolved: resolvedTickets,
        escalated: escalatedTickets,
        resolution_rate: resolutionRate,
      },
      sla_metrics: {
        total_with_sla: withSLA.length,
        within_sla: withinSLA.length,
        breached_sla: breachedSLA.length,
        compliance_rate: slaComplianceRate,
        avg_response_time_hours: avgResolutionTime,
      },
      fcr_metrics: {
        total_fcr: fcrTickets.length,
        resolved_fcr: resolvedFCR.length,
        fcr_rate: fcrRate,
        avg_fcr_time_minutes: avgFCRTime,
      },
      workload_metrics: {
        current_workload: currentWorkload,
        avg_tickets_per_agent: avgTicketsPerAgent,
        busiest_agent: busiestAgent,
        available_agents: Math.max(0, availableAgents),
      },
      trends: {
        vs_previous_period: {
          resolution_rate_change: Math.round((resolutionRate - previousResolutionRate) * 10) / 10,
          sla_compliance_change: Math.round((slaComplianceRate - previousSLACompliance) * 10) / 10,
          avg_time_change: Math.round((avgResolutionTime - previousAvgTime) * 10) / 10,
          volume_change: totalAssigned - previousTickets.length,
        },
      },
    };
  } catch (error) {
    console.error("Error getting team performance:", error);
    throw error;
  }
}

/**
 * Get performance metrics for all teams
 */
export async function getAllTeamsPerformance(
  period: "today" | "yesterday" | "last_7_days" | "last_30_days" | "this_month" | "last_month" | "custom" = "last_30_days",
  customStart?: Date,
  customEnd?: Date
): Promise<TeamPerformanceMetrics[]> {
  try {
    const teams = await ComplaintTeamModel.find().lean();
    const metrics = [];

    for (const team of teams) {
      const teamMetrics = await getTeamPerformance((team as any)._id.toString(), period, customStart, customEnd);
      if (teamMetrics) {
        metrics.push(teamMetrics);
      }
    }

    return metrics;
  } catch (error) {
    console.error("Error getting all teams performance:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════
// AGENT PERFORMANCE METRICS
// ═══════════════════════════════════════════════════════════════

/**
 * Get performance metrics for a specific agent
 */
export async function getAgentPerformance(
  agentId: string,
  period: "last_7_days" | "last_30_days" | "this_month" | "last_month" | "custom" = "last_30_days",
  customStart?: Date,
  customEnd?: Date
): Promise<AgentPerformanceMetrics | null> {
  try {
    const { start, end } = getDateRange(period, customStart, customEnd);

    // Get tickets assigned to this agent
    const currentTickets = await SupportModel.find({
      assign_to: agentId,
      created_at: { $gte: start, $lte: end },
    })
      .populate("support_category")
      .populate("complaint_team")
      .lean();

    if (currentTickets.length === 0) {
      return null;
    }

    // Find teams this agent belongs to
    const teams = await ComplaintTeamModel.find({
      $or: [
        { team_leader: agentId },
        { "team_members.agent": agentId },
      ],
    }).lean();

    const teamsFormatted = teams.map((t: any) => ({
      team_id: t._id.toString(),
      team_name: t.team_name,
      role: (t.team_leader.toString() === agentId ? "leader" : "member") as "leader" | "member",
    }));

    // Get agent info from tickets or teams
    const agentInfo = teams.find((t: any) => t.team_leader.toString() === agentId)
      || teams.find((t: any) => t.team_members.some((m: any) => m.agent.toString() === agentId));

    if (!agentInfo) {
      return null;
    }

    // Calculate ticket stats
    const totalAssigned = currentTickets.length;
    const openTickets = currentTickets.filter((t: any) =>
      ["pending", "inprogress"].includes(t.status)
    ).length;
    const resolvedTickets = currentTickets.filter((t: any) =>
      ["resolved", "closed"].includes(t.status)
    ).length;
    const escalatedTickets = currentTickets.filter((t: any) =>
      t.escalation_level && t.escalation_level > 0
    ).length;
    const resolutionRate = totalAssigned > 0
      ? Math.round((resolvedTickets / totalAssigned) * 100)
      : 0;

    // Calculate SLA metrics
    const withSLA = currentTickets.filter((t: any) => t.sla_deadline);
    const withinSLA = withSLA.filter((t: any) => {
      const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
      return resolvedAt && resolvedAt <= t.sla_deadline;
    });
    const breachedSLA = withSLA.length - withinSLA.length;

    const resolutionTimes = withSLA.map((t: any) => {
      const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
      return resolvedAt ? (resolvedAt.getTime() - (t.created_at as Date).getTime()) / (60 * 60 * 1000) : 0;
    }).filter((t: number) => t > 0);

    const avgResolutionTime = resolutionTimes.length > 0
      ? Math.round((resolutionTimes.reduce((a: number, b: number) => a + b, 0) / resolutionTimes.length) * 10) / 10
      : 0;

    const slaComplianceRate = withSLA.length > 0
      ? Math.round((withinSLA.length / withSLA.length) * 100)
      : 0;

    // Calculate FCR metrics
    const fcrTickets = currentTickets.filter((t: any) => t.ticket_type === "fcr");
    const resolvedFCR = fcrTickets.filter((t: any) =>
      ["resolved", "closed"].includes(t.status) && t.fcr_resolved_at
    );

    const fcrTimes = resolvedFCR.map((t: any) =>
      (t.fcr_resolved_at.getTime() - t.created_at.getTime()) / (60 * 1000)
    );
    const avgFCRTime = fcrTimes.length > 0
      ? Math.round((fcrTimes.reduce((a: number, b: number) => a + b, 0) / fcrTimes.length))
      : 0;

    const fcrRate = fcrTickets.length > 0
      ? Math.round((resolvedFCR.length / fcrTickets.length) * 100)
      : 0;

    // Calculate customer satisfaction
    const withFeedback = currentTickets.filter((t: any) => t.customer_satisfied !== undefined);
    const positiveFeedback = withFeedback.filter((t: any) => t.customer_satisfied).length;

    // Calculate activity metrics
    const firstResponses = currentTickets.filter((t: any) => t.first_response_at);
    const avgFirstResponseTime = firstResponses.length > 0
      ? firstResponses.reduce((sum: number, t: any) => {
          const minutes = (t.first_response_at.getTime() - (t.created_at as Date).getTime()) / (60 * 1000);
          return sum + minutes;
        }, 0) / firstResponses.length
      : 0;

    const daysInPeriod = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000)));
    const ticketsPerDay = Math.round((totalAssigned / daysInPeriod) * 10) / 10;

    // Get recent resolutions
    const recentResolutions = currentTickets
      .filter((t: any) => ["resolved", "closed"].includes(t.status))
      .sort((a: any, b: any) => {
        const aResolved = a.fcr_resolved_at || a.resolved_at || a.updated_at;
        const bResolved = b.fcr_resolved_at || b.resolved_at || b.updated_at;
        return bResolved.getTime() - aResolved.getTime();
      })
      .slice(0, 10)
      .map((t: any) => {
        const resolvedAt = t.fcr_resolved_at || t.resolved_at || t.updated_at;
        const resolutionTime = (resolvedAt.getTime() - t.created_at.getTime()) / (60 * 60 * 1000);
        return {
          ticket_number: t.ticket_number,
          ticket_type: t.ticket_type,
          category: (t.support_category as any)?.category_name || "Unknown",
          resolved_at: resolvedAt,
          resolution_time_hours: Math.round(resolutionTime * 10) / 10,
          sla_met: t.sla_deadline ? resolvedAt <= t.sla_deadline : true,
          customer_satisfied: t.customer_satisfied,
        };
      });

    return {
      agent_id: agentId,
      agent_name: `Agent ${agentId.slice(-6)}`,
      email: "",
      teams: teamsFormatted,
      period: { start, end },
      ticket_stats: {
        total_assigned: totalAssigned,
        open_tickets: openTickets,
        resolved_tickets: resolvedTickets,
        escalated_tickets: escalatedTickets,
        resolution_rate: resolutionRate,
      },
      sla_metrics: {
        total_with_sla: withSLA.length,
        within_sla: withinSLA.length,
        breached_sla: breachedSLA,
        compliance_rate: slaComplianceRate,
        avg_resolution_time_hours: avgResolutionTime,
      },
      fcr_metrics: {
        total_fcr: fcrTickets.length,
        resolved_fcr: resolvedFCR.length,
        fcr_rate: fcrRate,
        avg_fcr_time_minutes: avgFCRTime,
      },
      customer_satisfaction: {
        total_feedback: withFeedback.length,
        positive_feedback: positiveFeedback,
        satisfaction_rate: withFeedback.length > 0
          ? Math.round((positiveFeedback / withFeedback.length) * 100)
          : 0,
        avg_rating: 0, // Would need rating field
      },
      activity_metrics: {
        avg_first_response_time_minutes: Math.round(avgFirstResponseTime),
        avg_handling_time_minutes: Math.round(avgResolutionTime * 60),
        tickets_per_day: ticketsPerDay,
      },
      recent_resolutions: recentResolutions,
    };
  } catch (error) {
    console.error("Error getting agent performance:", error);
    throw error;
  }
}

/**
 * Get performance metrics for all agents in a team
 */
export async function getTeamAgentsPerformance(
  teamId: string,
  period: "last_7_days" | "last_30_days" | "this_month" | "last_month" | "custom" = "last_30_days",
  customStart?: Date,
  customEnd?: Date
): Promise<AgentPerformanceMetrics[]> {
  try {
    const team = await ComplaintTeamModel.findById(teamId).lean();
    if (!team) {
      return [];
    }

    const agentIds = [
      (team as any).team_leader?.toString(),
      ...((team as any).team_members || []).map((m: any) => m.agent?.toString()),
    ].filter(Boolean);

    const metrics = [];
    for (const agentId of agentIds) {
      const agentMetrics = await getAgentPerformance(agentId, period, customStart, customEnd);
      if (agentMetrics) {
        metrics.push(agentMetrics);
      }
    }

    return metrics;
  } catch (error) {
    console.error("Error getting team agents performance:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════
// SLA REPORTS
// ═══════════════════════════════════════════════════════════════

/**
 * Generate SLA compliance report
 */
export async function generateSLAReport(
  period: "last_7_days" | "last_30_days" | "this_month" | "last_month" | "custom" = "last_30_days",
  filters?: {
    team_id?: string;
    category_id?: string;
  },
  customStart?: Date,
  customEnd?: Date
): Promise<SLAReport> {
  try {
    const { start, end } = getDateRange(period, customStart, customEnd);

    // Build match filter
    const matchFilter: any = {
      ticket_type: "complaint",
      created_at: { $gte: start, $lte: end },
    };

    if (filters?.team_id) {
      matchFilter.complaint_team = filters.team_id;
    }

    if (filters?.category_id) {
      matchFilter.support_category = filters.category_id;
    }

    // Get all complaints in period
    const complaints = await SupportModel.find(matchFilter)
      .populate("support_category")
      .populate("complaint_team")
      .populate("assign_to")
      .lean();

    const totalComplaints = complaints.length;
    const withSLA = complaints.filter((c: any) => c.sla_deadline);
    const withinSLA = withSLA.filter((c: any) => {
      const resolvedAt = c.fcr_resolved_at || c.resolved_at || c.updated_at;
      return resolvedAt && resolvedAt <= c.sla_deadline;
    });
    const breachedSLA = withSLA.filter((c: any) => {
      const resolvedAt = c.fcr_resolved_at || c.resolved_at || c.updated_at;
      return !resolvedAt || resolvedAt > c.sla_deadline;
    });

    const coverageRate = totalComplaints > 0
      ? Math.round((withSLA.length / totalComplaints) * 100)
      : 0;
    const overallComplianceRate = withSLA.length > 0
      ? Math.round((withinSLA.length / withSLA.length) * 100)
      : 0;

    // Calculate by priority
    const priorityMap = new Map<string, { total: number; within: number; breached: number; times: number[] }>();
    for (const complaint of withSLA as any[]) {
      const priority = complaint.priority === "high" ? "critical" :
                       complaint.priority === "medium" ? "urgent" : "normal";

      if (!priorityMap.has(priority)) {
        priorityMap.set(priority, { total: 0, within: 0, breached: 0, times: [] });
      }

      const data = priorityMap.get(priority)!;
      data.total++;

      const resolvedAt = complaint.fcr_resolved_at || complaint.resolved_at || complaint.updated_at;
      if (resolvedAt && resolvedAt <= complaint.sla_deadline) {
        data.within++;
      } else {
        data.breached++;
      }

      if (resolvedAt) {
        const hours = (resolvedAt.getTime() - complaint.created_at.getTime()) / (60 * 60 * 1000);
        data.times.push(hours);
      }
    }

    const byPriority = Array.from(priorityMap.entries()).map(([priority, data]) => ({
      priority,
      total: data.total,
      within_sla: data.within,
      breached_sla: data.breached,
      compliance_rate: data.total > 0 ? Math.round((data.within / data.total) * 100) : 0,
      avg_resolution_time_hours: data.times.length > 0
        ? Math.round((data.times.reduce((a: number, b: number) => a + b, 0) / data.times.length) * 10) / 10
        : 0,
    }));

    // Calculate by category
    const categoryMap = new Map<string, { name: string; total: number; within: number; breached: number; times: number[] }>();
    for (const complaint of withSLA as any[]) {
      const categoryId = (complaint.support_category as any)?._id?.toString() || "unknown";
      const categoryName = (complaint.support_category as any)?.category_name || "Unknown";

      if (!categoryMap.has(categoryId)) {
        categoryMap.set(categoryId, { name: categoryName, total: 0, within: 0, breached: 0, times: [] });
      }

      const data = categoryMap.get(categoryId)!;
      data.total++;

      const resolvedAt = complaint.fcr_resolved_at || complaint.resolved_at || complaint.updated_at;
      if (resolvedAt && resolvedAt <= complaint.sla_deadline) {
        data.within++;
      } else {
        data.breached++;
      }

      if (resolvedAt) {
        const hours = (resolvedAt.getTime() - complaint.created_at.getTime()) / (60 * 60 * 1000);
        data.times.push(hours);
      }
    }

    const byCategory = Array.from(categoryMap.entries()).map(([categoryId, data]) => ({
      category_id: categoryId,
      category_name: data.name,
      total: data.total,
      within_sla: data.within,
      breached_sla: data.breached,
      compliance_rate: data.total > 0 ? Math.round((data.within / data.total) * 100) : 0,
      avg_resolution_time_hours: data.times.length > 0
        ? Math.round((data.times.reduce((a: number, b: number) => a + b, 0) / data.times.length) * 10) / 10
        : 0,
    }));

    // Calculate by team
    const teamMap = new Map<string, { name: string; total: number; within: number; breached: number; times: number[] }>();
    for (const complaint of withSLA as any[]) {
      const teamId = (complaint.complaint_team as any)?._id?.toString();
      if (!teamId) continue;

      const teamName = (complaint.complaint_team as any)?.team_name || "Unknown";

      if (!teamMap.has(teamId)) {
        teamMap.set(teamId, { name: teamName, total: 0, within: 0, breached: 0, times: [] });
      }

      const data = teamMap.get(teamId)!;
      data.total++;

      const resolvedAt = complaint.fcr_resolved_at || complaint.resolved_at || complaint.updated_at;
      if (resolvedAt && resolvedAt <= complaint.sla_deadline) {
        data.within++;
      } else {
        data.breached++;
      }

      if (resolvedAt) {
        const hours = (resolvedAt.getTime() - complaint.created_at.getTime()) / (60 * 60 * 1000);
        data.times.push(hours);
      }
    }

    const byTeam = Array.from(teamMap.entries()).map(([teamId, data]) => ({
      team_id: teamId,
      team_name: data.name,
      total: data.total,
      within_sla: data.within,
      breached_sla: data.breached,
      compliance_rate: data.total > 0 ? Math.round((data.within / data.total) * 100) : 0,
      avg_resolution_time_hours: data.times.length > 0
        ? Math.round((data.times.reduce((a: number, b: number) => a + b, 0) / data.times.length) * 10) / 10
        : 0,
    }));

    // Breaches detail
    const breachesDetail = breachedSLA.map((c: any) => {
      const resolvedAt = c.fcr_resolved_at || c.resolved_at || c.updated_at;
      const breachHours = resolvedAt
        ? Math.round(((resolvedAt.getTime() - c.sla_deadline.getTime()) / (60 * 60 * 1000)) * 10) / 10
        : 0;

      return {
        ticket_number: c.ticket_number,
        priority: c.priority,
        category: (c.support_category as any)?.category_name || "Unknown",
        team: (c.complaint_team as any)?.team_name || "Unassigned",
        assigned_to: (c.assign_to as any)?.name || "Unassigned",
        deadline: c.sla_deadline,
        resolved_at: resolvedAt || undefined,
        breach_hours: breachHours,
        escalation_level: c.escalation_level || 0,
      };
    });

    // Warnings summary
    const warningsSummary = {
      first_warnings_sent: complaints.filter((c: any) => c.sla_warning_first_sent).length,
      second_warnings_sent: complaints.filter((c: any) => c.sla_warning_second_sent).length,
      critical_warnings_sent: complaints.filter((c: any) => c.sla_warning_critical_sent).length,
      total_warnings: complaints.filter((c: any) =>
        c.sla_warning_first_sent || c.sla_warning_second_sent || c.sla_warning_critical_sent
      ).length,
    };

    return {
      period: { start, end },
      summary: {
        total_complaints: totalComplaints,
        complaints_with_sla: withSLA.length,
        coverage_rate: coverageRate,
        complaints_within_sla: withinSLA.length,
        complaints_breached_sla: breachedSLA.length,
        overall_compliance_rate: overallComplianceRate,
      },
      by_priority: byPriority,
      by_category: byCategory,
      by_team: byTeam,
      breaches_detail: breachesDetail,
      warnings_summary: warningsSummary,
    };
  } catch (error) {
    console.error("Error generating SLA report:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════
// ESCALATION REPORTS
// ═══════════════════════════════════════════════════════════════

/**
 * Generate escalation report
 */
export async function generateEscalationReport(
  period: "last_7_days" | "last_30_days" | "this_month" | "last_month" | "custom" = "last_30_days",
  filters?: {
    team_id?: string;
    category_id?: string;
  },
  customStart?: Date,
  customEnd?: Date
): Promise<EscalationReport> {
  try {
    const { start, end } = getDateRange(period, customStart, customEnd);

    // Build match filter
    const matchFilter: any = {
      ticket_type: "complaint",
      created_at: { $gte: start, $lte: end },
    };

    if (filters?.team_id) {
      matchFilter.complaint_team = filters.team_id;
    }

    if (filters?.category_id) {
      matchFilter.support_category = filters.category_id;
    }

    // Get all complaints in period
    const complaints = await SupportModel.find(matchFilter)
      .populate("support_category")
      .populate("complaint_team")
      .populate("assign_to")
      .lean();

    const totalComplaints = complaints.length;
    const escalatedComplaints = complaints.filter((c: any) => c.escalation_level && c.escalation_level > 0);
    const escalationRate = totalComplaints > 0
      ? Math.round((escalatedComplaints.length / totalComplaints) * 100)
      : 0;

    // Count by level
    const level1 = escalatedComplaints.filter((c: any) => c.escalation_level === 1).length;
    const level2 = escalatedComplaints.filter((c: any) => c.escalation_level === 2).length;
    const level3 = escalatedComplaints.filter((c: any) => c.escalation_level === 3).length;

    // Count resolved at each level
    const resolvedAtLevel1 = escalatedComplaints.filter((c: any) =>
      c.escalation_level === 1 && ["resolved", "closed"].includes(c.status)
    ).length;
    const resolvedAtLevel2 = escalatedComplaints.filter((c: any) =>
      c.escalation_level === 2 && ["resolved", "closed"].includes(c.status)
    ).length;
    const resolvedAtLevel3 = escalatedComplaints.filter((c: any) =>
      c.escalation_level === 3 && ["resolved", "closed"].includes(c.status)
    ).length;

    // By team
    const teamMap = new Map<string, { name: string; total: number; levels: number[] }>();
    for (const complaint of escalatedComplaints as any[]) {
      const teamId = (complaint.complaint_team as any)?._id?.toString();
      if (!teamId) continue;

      const teamName = (complaint.complaint_team as any)?.team_name || "Unknown";

      if (!teamMap.has(teamId)) {
        teamMap.set(teamId, { name: teamName, total: 0, levels: [] });
      }

      const data = teamMap.get(teamId)!;
      data.total++;
      data.levels.push(complaint.escalation_level);
    }

    const byTeam = Array.from(teamMap.entries()).map(([teamId, data]) => {
      const avgLevel = data.levels.length > 0
        ? data.levels.reduce((a: number, b: number) => a + b, 0) / data.levels.length
        : 0;
      const teamTotal = complaints.filter((c: any) =>
        (c.complaint_team as any)?._id?.toString() === teamId
      ).length;

      return {
        team_id: teamId,
        team_name: data.name,
        total_escalated: data.total,
        escalation_rate: teamTotal > 0 ? Math.round((data.total / teamTotal) * 100) : 0,
        avg_level: Math.round(avgLevel * 10) / 10,
      };
    });

    // By category
    const categoryMap = new Map<string, { name: string; total: number }>();
    for (const complaint of escalatedComplaints as any[]) {
      const categoryId = (complaint.support_category as any)?._id?.toString();
      const categoryName = (complaint.support_category as any)?.category_name || "Unknown";

      if (!categoryMap.has(categoryId)) {
        categoryMap.set(categoryId, { name: categoryName, total: 0 });
      }

      categoryMap.get(categoryId)!.total++;
    }

    const byCategory = Array.from(categoryMap.entries()).map(([categoryId, data]) => {
      const catTotal = complaints.filter((c: any) =>
        (c.support_category as any)?._id?.toString() === categoryId
      ).length;

      return {
        category_id: categoryId,
        category_name: data.name,
        total_escalated: data.total,
        escalation_rate: catTotal > 0 ? Math.round((data.total / catTotal) * 100) : 0,
      };
    });

    // By priority
    const priorityMap = new Map<string, number>();
    for (const complaint of escalatedComplaints as any[]) {
      const priority = complaint.priority || "normal";
      priorityMap.set(priority, (priorityMap.get(priority) || 0) + 1);
    }

    const byPriority = Array.from(priorityMap.entries()).map(([priority, total]) => {
      const priorityTotal = complaints.filter((c: any) => c.priority === priority).length;

      return {
        priority,
        total_escalated: total,
        escalation_rate: priorityTotal > 0 ? Math.round((total / priorityTotal) * 100) : 0,
      };
    });

    // Escalation timeline (daily)
    const timelineMap = new Map<string, { escalated: number; resolved: number }>();
    const dayMs = 24 * 60 * 60 * 1000;

    for (let date = new Date(start); date <= end; date = new Date(date.getTime() + dayMs)) {
      const dateKey = date.toISOString().split("T")[0];
      timelineMap.set(dateKey, { escalated: 0, resolved: 0 });
    }

    for (const complaint of complaints as any[]) {
      const createdKey = complaint.created_at.toISOString().split("T")[0];
      if (timelineMap.has(createdKey)) {
        const data = timelineMap.get(createdKey)!;
        if (complaint.escalation_level > 0) {
          data.escalated++;
        }
      }

      const resolvedAt = complaint.fcr_resolved_at || complaint.resolved_at || complaint.updated_at;
      if (resolvedAt && complaint.escalation_level > 0) {
        const resolvedKey = resolvedAt.toISOString().split("T")[0];
        if (timelineMap.has(resolvedKey)) {
          timelineMap.get(resolvedKey)!.resolved++;
        }
      }
    }

    const escalationTimeline = Array.from(timelineMap.entries()).map(([date, data]) => ({
      date,
      escalated_count: data.escalated,
      resolved_count: data.resolved,
    }));

    // Currently escalated
    const currentlyEscalated = complaints
      .filter((c: any) => c.escalation_level > 0 && ["pending", "inprogress"].includes(c.status))
      .map((c: any) => {
        const escalatedAt = c.reassignment_history?.[0]?.assigned_at || c.created_at;
        const daysAtLevel = Math.floor((Date.now() - escalatedAt.getTime()) / dayMs);

        return {
          ticket_number: c.ticket_number,
          level: c.escalation_level,
          priority: c.priority,
          category: (c.support_category as any)?.category_name || "Unknown",
          team: (c.complaint_team as any)?.team_name || "Unassigned",
          assigned_to: (c.assign_to as any)?.name || "Unassigned",
          days_at_level: daysAtLevel,
        };
      });

    // Top escalation reasons - extract from escalation_history
    const reasonCounts = new Map<string, number>();
    for (const complaint of escalatedComplaints as any[]) {
      const escalationHistory = complaint.escalation_history || [];
      for (const escalation of escalationHistory) {
        if (escalation.reason) {
          reasonCounts.set(escalation.reason, (reasonCounts.get(escalation.reason) || 0) + 1);
        }
      }
    }

    // If no escalation reasons found but we have escalated complaints, use generic reason
    if (reasonCounts.size === 0 && escalatedComplaints.length > 0) {
      reasonCounts.set("Not specified", escalatedComplaints.length);
    }

    const topEscalationReasons = Array.from(reasonCounts.entries())
      .map(([reason, count]) => ({
        reason,
        count,
        percentage: escalatedComplaints.length > 0
          ? Math.round((count / escalatedComplaints.length) * 100)
          : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return {
      period: { start, end },
      summary: {
        total_escalated: escalatedComplaints.length,
        escalation_rate: escalationRate,
        by_level: {
          level_1: level1,
          level_2: level2,
          level_3: level3,
        },
        resolved_at_level: {
          resolved_at_level_1: resolvedAtLevel1,
          resolved_at_level_2: resolvedAtLevel2,
          resolved_at_level_3: resolvedAtLevel3,
          escalated_to_level_3: level3,
        },
      },
      by_team: byTeam,
      by_category: byCategory,
      by_priority: byPriority,
      escalation_timeline: escalationTimeline,
      top_escalation_reasons: topEscalationReasons,
      currently_escalated: currentlyEscalated,
    };
  } catch (error) {
    console.error("Error generating escalation report:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════
// TIME SERIES DATA
// ═══════════════════════════════════════════════════════════════

/**
 * Get time series data for charts
 */
export async function getTimeSeriesData(
  metric: "complaints" | "resolutions" | "escalations" | "sla_breaches" | "fcr_resolved",
  period: "last_7_days" | "last_30_days" | "this_month" | "last_month" | "custom" = "last_30_days",
  granularity: "hour" | "day" | "week" = "day",
  filters?: {
    team_id?: string;
    agent_id?: string;
    category_id?: string;
  },
  customStart?: Date,
  customEnd?: Date
): Promise<TimeSeriesDataPoint[]> {
  try {
    const { start, end } = getDateRange(period, customStart, customEnd);

    // Build match filter
    const matchFilter: any = {
      created_at: { $gte: start, $lte: end },
    };

    if (filters?.team_id) {
      matchFilter.complaint_team = filters.team_id;
    }

    if (filters?.agent_id) {
      matchFilter.assign_to = filters.agent_id;
    }

    if (filters?.category_id) {
      matchFilter.support_category = filters.category_id;
    }

    // Get complaints
    const complaints = await SupportModel.find(matchFilter).lean();

    // Group by time period
    const dataMap = new Map<string, number>();

    // Initialize all periods
    const periodMs = granularity === "hour" ? 60 * 60 * 1000 :
                    granularity === "day" ? 24 * 60 * 60 * 1000 :
                    7 * 24 * 60 * 60 * 1000;

    for (let time = start.getTime(); time <= end.getTime(); time += periodMs) {
      const date = new Date(time);
      const key = granularity === "hour"
        ? date.toISOString().slice(0, 13) + ":00"
        : granularity === "day"
        ? date.toISOString().split("T")[0]
        : getWeekKey(date);
      dataMap.set(key, 0);
    }

    // Count metrics
    for (const complaint of complaints as any[]) {
      let timestamp: Date;
      let count = true;

      switch (metric) {
        case "complaints":
          timestamp = complaint.created_at;
          break;
        case "resolutions":
          timestamp = complaint.fcr_resolved_at || complaint.resolved_at || complaint.updated_at;
          count = ["resolved", "closed"].includes(complaint.status);
          break;
        case "escalations":
          timestamp = complaint.created_at;
          count = complaint.escalation_level > 0;
          break;
        case "sla_breaches":
          timestamp = complaint.sla_breach_at || complaint.updated_at;
          count = !!complaint.sla_breach_at;
          break;
        case "fcr_resolved":
          timestamp = complaint.fcr_resolved_at;
          count = complaint.ticket_type === "fcr" && !!complaint.fcr_resolved_at;
          break;
        default:
          continue;
      }

      if (!count || !timestamp) continue;

      const key = granularity === "hour"
        ? timestamp.toISOString().slice(0, 13) + ":00"
        : granularity === "day"
        ? timestamp.toISOString().split("T")[0]
        : getWeekKey(timestamp);

      if (dataMap.has(key)) {
        dataMap.set(key, dataMap.get(key)! + 1);
      }
    }

    return Array.from(dataMap.entries()).map(([date, value]) => ({
      date,
      value,
    }));
  } catch (error) {
    console.error("Error getting time series data:", error);
    throw error;
  }
}

/**
 * Get week key for grouping
 */
function getWeekKey(date: Date): string {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(d.setDate(diff));
  return `W${monday.getFullYear()}-${Math.ceil((monday.getTime() - new Date(monday.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000))}`;
}
