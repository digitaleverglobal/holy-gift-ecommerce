/**
 * ═══════════════════════════════════════════════════════════════
 * FCR (FIRST CALL RESOLUTION) SERVICE
 * ═══════════════════════════════════════════════════════════════
 *
 * This service handles:
 * 1. FCR quick-resolve workflow
 * 2. FCR to Complaint conversion
 * 3. FCR statistics and reporting
 * 4. FCR performance metrics
 */

import { SupportModel } from "../../support/schema/support.schema";
import { CustomerModel } from "../../../customer/schema/customerSchema";
import { ComplaintTeamModel } from "../../complaintTeam/schema/complaintTeam.schema";
import { SLAConfigurationModel } from "../../slaConfiguration/schema/slaConfiguration.schema";
import { autoAssignComplaint } from "./assignmentService";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface FCRResolveInput {
  ticket_id: string;
  resolved_by: string;
  resolution_notes: string;
  customer_satisfied?: boolean;
  customer_feedback?: string;
}

export interface FCRConvertInput {
  ticket_id: string;
  converted_by: string;
  reason: string;
  team_id?: string; // Optional - will auto-assign if not provided
  sla_priority?: "critical" | "urgent" | "normal";
}

export interface FCRStatistics {
  period: {
    start: Date;
    end: Date;
  };
  summary: {
    total_fcr_tickets: number;
    resolved_fcr: number;
    converted_to_complaint: number;
    pending_fcr: number;
    fcr_rate: number;
    avg_resolution_time_minutes: number;
    customer_satisfaction_rate: number;
  };
  trends: {
    vs_previous_period: {
      fcr_rate_change: number;
      volume_change: number;
      avg_time_change: number;
      satisfaction_change: number;
    };
  };
  by_agent: Array<{
    agent_id: string;
    agent_name: string;
    total_fcr: number;
    resolved_fcr: number;
    fcr_rate: number;
    avg_time_minutes: number;
    satisfaction_rate: number;
  }>;
  by_category: Array<{
    category_id: string;
    category_name: string;
    total_fcr: number;
    resolved_fcr: number;
    converted_to_complaint: number;
    fcr_rate: number;
    avg_time_minutes: number;
  }>;
  top_resolvers: Array<{
    agent_id: string;
    agent_name: string;
    resolved_count: number;
    avg_time_minutes: number;
    satisfaction_rate: number;
  }>;
  recent_resolutions: Array<{
    ticket_number: string;
    customer_name: string;
    category: string;
    resolved_at: Date;
    resolved_by: string;
    resolution_time_minutes: number;
    customer_satisfied?: boolean;
  }>;
  recent_conversions: Array<{
    ticket_number: string;
    customer_name: string;
    category: string;
    converted_at: Date;
    converted_by: string;
    reason: string;
  }>;
}

export interface FCRPerformanceMetrics {
  agent_id?: string;
  team_id?: string;
  period: {
    start: Date;
    end: Date;
  };
  overall_fcr_rate: number;
  target_fcr_rate: number;
  performance_status: "excellent" | "good" | "fair" | "poor";
  total_handled: number;
  resolved_on_first_contact: number;
  converted_to_complaint: number;
  avg_resolution_time_minutes: number;
  customer_satisfaction_rate: number;
  breakdown_by_time: Array<{
    hour: number;
    total: number;
    resolved: number;
    fcr_rate: number;
  }>;
  breakdown_by_day: Array<{
    day: string;
    total: number;
    resolved: number;
    fcr_rate: number;
  }>;
}

// ═══════════════════════════════════════════════════════════════
// FCR QUICK RESOLVE
// ═══════════════════════════════════════════════════════════════

/**
 * Quick resolve an FCR ticket
 * Sets FCR-specific fields and closes the ticket
 */
export async function quickResolveFCR(input: FCRResolveInput): Promise<any> {
  try {
    const { ticket_id, resolved_by, resolution_notes, customer_satisfied, customer_feedback } = input;

    // Find the ticket
    const ticket = await SupportModel.findById(ticket_id);

    if (!ticket) {
      throw new Error("Ticket not found");
    }

    // Verify it's an FCR ticket
    if ((ticket as any).ticket_type !== "fcr") {
      throw new Error("Only FCR tickets can be quick-resolved");
    }

    // Verify ticket is in a resolvable state
    if (!["pending", "inprogress"].includes((ticket as any).status)) {
      throw new Error("Ticket is not in a resolvable state");
    }

    const now = new Date();
    const resolutionTime = now.getTime() - (ticket as any).created_at.getTime();
    const resolutionMinutes = Math.round(resolutionTime / (60 * 1000));

    // Update ticket with FCR resolution details
    await SupportModel.findByIdAndUpdate(ticket_id, {
      status: "resolved",
      fcr_resolved_at: now,
      fcr_resolved_by: resolved_by,
      fcr_resolution_notes: resolution_notes,
      customer_satisfied,
      customer_feedback,
      completed_by: resolved_by,
      updated_at: now,
    });

    // Update customer stats
    await updateCustomerFCRStats((ticket as any).customer_number, true, resolutionMinutes, customer_satisfied);

    // Fetch updated ticket with correct field names
    const updatedTicket = await SupportModel.findById(ticket_id)
      .populate("support_category", "category_name")
      .populate("assign_to", "name email role")
      .populate("assign_by", "name email role")
      .lean();

    return {
      success: true,
      message: "FCR ticket resolved successfully",
      ticket: updatedTicket,
      resolution_time_minutes: resolutionMinutes,
    };
  } catch (error) {
    console.error("Error quick-resolving FCR:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════
// FCR TO COMPLAINT CONVERSION
// ═══════════════════════════════════════════════════════════════

/**
 * Convert an FCR ticket to a Complaint
 * Used when the issue requires investigation or cannot be resolved immediately
 */
export async function convertToComplaint(input: FCRConvertInput): Promise<any> {
  try {
    const { ticket_id, converted_by, reason, team_id, sla_priority } = input;

    // Find the ticket
    const ticket = await SupportModel.findById(ticket_id);

    if (!ticket) {
      throw new Error("Ticket not found");
    }

    // Verify it's an FCR ticket
    if ((ticket as any).ticket_type !== "fcr") {
      throw new Error("Only FCR tickets can be converted to complaints");
    }

    // Convert to complaint
    const now = new Date();
    const updateData: any = {
      ticket_type: "complaint",
      status: "inprogress",
      resolution_started_at: now,
      updated_at: now,
    };

    // Set SLA priority
    if (sla_priority) {
      updateData.sla_priority = sla_priority;
    }

    // Assign to team or auto-assign
    let assignedTeamId = team_id;
    if (!assignedTeamId) {
      // Auto-assign based on category and availability
      const autoAssign = await autoAssignComplaint(null, {
        priority: sla_priority || "normal",
        category_id: (ticket as any).support_category,
        preferred_agent_id: undefined,
        skip_workload_balance: false,
      });
      if (autoAssign.success && autoAssign.team_id) {
        assignedTeamId = autoAssign.team_id;
        updateData.complaint_team = autoAssign.team_id;
        if (autoAssign.assigned_agent_id) {
          updateData.assign_to = autoAssign.assigned_agent_id;
        }
      }
    } else {
      updateData.complaint_team = assignedTeamId;
    }

    // Set SLA deadline if team assigned
    if (assignedTeamId) {
      const team = await ComplaintTeamModel.findById(assignedTeamId).lean();
      if (team) {
        const priority = sla_priority || "normal";
        // Calculate SLA deadline based on team's SLA configuration
        const slaHours = (team as any).sla_config?.[`${priority}_hours`] || 72;
        updateData.sla_deadline = new Date(Date.now() + slaHours * 60 * 60 * 1000);
      }
    }

    // Add conversion note to communications
    const conversionNote = {
      sent_by: converted_by,
      sender_type: "admin" as const,
      message: `Ticket converted from FCR to Complaint. Reason: ${reason}`,
      attachments: [],
      is_internal: true,
      created_at: now,
    };

    updateData.$push = {
      communications: conversionNote,
    };

    await SupportModel.findByIdAndUpdate(ticket_id, updateData);

    // Update customer stats
    await updateCustomerFCRStats((ticket as any).customer_number, false, 0, false);

    // Fetch updated ticket
    const updatedTicket = await SupportModel.findById(ticket_id)
      .populate("support_category", "category_name")
      .populate("complaint_team")
      .populate("assign_to")
      .lean();

    return {
      success: true,
      message: "FCR ticket converted to complaint successfully",
      ticket: updatedTicket,
      assigned_team: assignedTeamId,
    };
  } catch (error) {
    console.error("Error converting FCR to complaint:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════
// FCR STATISTICS
// ═══════════════════════════════════════════════════════════════

/**
 * Get comprehensive FCR statistics for a period
 */
export async function getFCRStatistics(
  period: "today" | "yesterday" | "last_7_days" | "last_30_days" | "this_month" | "last_month" | "this_year" | "custom" = "last_30_days",
  filters?: {
    agent_id?: string;
    team_id?: string;
    category_id?: string;
  },
  customStart?: Date,
  customEnd?: Date
): Promise<FCRStatistics> {
  try {
    const { start, end, previous_start, previous_end } = getDateRange(period, customStart, customEnd);

    // Build match filter
    const baseFilter: any = {
      ticket_type: "fcr",
      created_at: { $gte: start, $lte: end },
    };

    const previousFilter: any = {
      ticket_type: "fcr",
      created_at: { $gte: previous_start, $lte: previous_end },
    };

    if (filters?.agent_id) {
      baseFilter.assign_to = filters.agent_id;
      previousFilter.assign_to = filters.agent_id;
    }
    if (filters?.team_id) {
      baseFilter.complaint_team = filters.team_id;
      previousFilter.complaint_team = filters.team_id;
    }
    if (filters?.category_id) {
      baseFilter.support_category = filters.category_id;
      previousFilter.support_category = filters.category_id;
    }

    // Get FCR tickets for current and previous period
    const conversionFilter: any = {
      ticket_type: "complaint",
      updated_at: { $gte: start, $lte: end },
      "communications.message": /converted from FCR/i,
    };
    if (filters?.agent_id) conversionFilter.assign_to = filters.agent_id;
    if (filters?.team_id) conversionFilter.complaint_team = filters.team_id;
    if (filters?.category_id) conversionFilter.support_category = filters.category_id;

    const [currentFCR, previousFCR, convertedToComplaint] = await Promise.all([
      SupportModel.find(baseFilter)
        .populate("support_category", "category_name")
        .populate("assign_to")
        .lean(),
      SupportModel.find(previousFilter).lean(),
      SupportModel.countDocuments(conversionFilter),
    ]);

    // Calculate summary metrics
    const totalFCRTickets = currentFCR.length + convertedToComplaint;
    const resolvedFCR = currentFCR.filter((t: any) =>
      t.status === "resolved" && t.fcr_resolved_at
    ).length;
    const pendingFCR = currentFCR.filter((t: any) =>
      ["pending", "inprogress"].includes(t.status)
    ).length;

    const fcrRate = totalFCRTickets > 0
      ? Math.round((resolvedFCR / totalFCRTickets) * 100)
      : 0;

    // Calculate average resolution time
    const resolvedWithTime = currentFCR.filter((t: any) =>
      t.fcr_resolved_at
    );

    const avgResolutionTime = resolvedWithTime.length > 0
      ? resolvedWithTime.reduce((sum: number, t: any) => {
          const minutes = (t.fcr_resolved_at.getTime() - t.created_at.getTime()) / (60 * 1000);
          return sum + minutes;
        }, 0) / resolvedWithTime.length
      : 0;

    // Calculate customer satisfaction rate
    const withFeedback = currentFCR.filter((t: any) => t.customer_satisfied !== undefined);
    const positiveFeedback = withFeedback.filter((t: any) => t.customer_satisfied).length;
    const satisfactionRate = withFeedback.length > 0
      ? Math.round((positiveFeedback / withFeedback.length) * 100)
      : 0;

    // Calculate previous period metrics for trends
    const previousTotal = previousFCR.length;
    const previousResolved = previousFCR.filter((t: any) =>
      t.status === "resolved" && t.fcr_resolved_at
    ).length;
    const previousFCRRate = previousTotal > 0
      ? (previousResolved / previousTotal) * 100
      : 0;

    const previousResolvedWithTime = previousFCR.filter((t: any) => t.fcr_resolved_at);
    const previousAvgTime = previousResolvedWithTime.length > 0
      ? previousResolvedWithTime.reduce((sum: number, t: any) => {
          const minutes = (t.fcr_resolved_at.getTime() - t.created_at.getTime()) / (60 * 1000);
          return sum + minutes;
        }, 0) / previousResolvedWithTime.length
      : 0;

    const previousWithFeedback = previousFCR.filter((t: any) => t.customer_satisfied !== undefined);
    const previousPositive = previousWithFeedback.filter((t: any) => t.customer_satisfied).length;
    const previousSatisfaction = previousWithFeedback.length > 0
      ? (previousPositive / previousWithFeedback.length) * 100
      : 0;

    // Calculate trends
    const fcrRateChange = fcrRate - previousFCRRate;
    const volumeChange = totalFCRTickets - previousTotal;
    const avgTimeChange = avgResolutionTime - previousAvgTime;
    const satisfactionChange = satisfactionRate - previousSatisfaction;

    // Calculate by agent
    const agentMap = new Map<string, {
      agent_name: string;
      total: number;
      resolved: number;
      times: number[];
      satisfied: number;
      with_feedback: number;
    }>();

    for (const ticket of currentFCR as any[]) {
      const agentId = ticket.assign_to?._id?.toString();
      if (!agentId) continue;

      const agentName = ticket.assign_to?.name || "Unknown";
      const existing = agentMap.get(agentId);

      if (!existing) {
        agentMap.set(agentId, {
          agent_name: agentName,
          total: 0,
          resolved: 0,
          times: [],
          satisfied: 0,
          with_feedback: 0,
        });
      }

      const agent = agentMap.get(agentId)!;
      agent.total++;

      if (ticket.fcr_resolved_at) {
        agent.resolved++;
        const minutes = (ticket.fcr_resolved_at.getTime() - ticket.created_at.getTime()) / (60 * 1000);
        agent.times.push(minutes);
      }

      if (ticket.customer_satisfied !== undefined) {
        agent.with_feedback++;
        if (ticket.customer_satisfied) {
          agent.satisfied++;
        }
      }
    }

    const byAgent = Array.from(agentMap.entries()).map(([agentId, data]) => ({
      agent_id: agentId,
      agent_name: data.agent_name,
      total_fcr: data.total,
      resolved_fcr: data.resolved,
      fcr_rate: data.total > 0 ? Math.round((data.resolved / data.total) * 100) : 0,
      avg_time_minutes: data.times.length > 0
        ? Math.round((data.times.reduce((a, b) => a + b, 0) / data.times.length))
        : 0,
      satisfaction_rate: data.with_feedback > 0
        ? Math.round((data.satisfied / data.with_feedback) * 100)
        : 0,
    }));

    // Calculate by category
    const categoryMap = new Map<string, {
      category_name: string;
      total: number;
      resolved: number;
      converted: number;
      times: number[];
    }>();

    for (const ticket of currentFCR as any[]) {
      const categoryId = (ticket.support_category as any)?._id?.toString() || "unknown";
      const categoryName = (ticket.support_category as any)?.category_name || "Unknown";
      const existing = categoryMap.get(categoryId);

      if (!existing) {
        categoryMap.set(categoryId, {
          category_name: categoryName,
          total: 0,
          resolved: 0,
          converted: 0,
          times: [],
        });
      }

      const category = categoryMap.get(categoryId)!;
      category.total++;

      if (ticket.fcr_resolved_at) {
        category.resolved++;
        const minutes = (ticket.fcr_resolved_at.getTime() - ticket.created_at.getTime()) / (60 * 1000);
        category.times.push(minutes);
      }
    }

    const byCategory = Array.from(categoryMap.entries()).map(([categoryId, data]) => ({
      category_id: categoryId,
      category_name: data.category_name,
      total_fcr: data.total,
      resolved_fcr: data.resolved,
      converted_to_complaint: data.converted,
      fcr_rate: data.total > 0 ? Math.round((data.resolved / data.total) * 100) : 0,
      avg_time_minutes: data.times.length > 0
        ? Math.round((data.times.reduce((a, b) => a + b, 0) / data.times.length))
        : 0,
    }));

    // Top resolvers
    const topResolvers = byAgent
      .filter(a => a.resolved_fcr > 0)
      .sort((a, b) => b.resolved_fcr - a.resolved_fcr)
      .slice(0, 10);

    // Recent resolutions
    const recentResolutions = await SupportModel.find({
      ticket_type: "fcr",
      status: "resolved",
      fcr_resolved_at: { $exists: true },
    })
      .populate("support_category", "category_name")
      .populate("assign_to")
      .sort({ fcr_resolved_at: -1 })
      .limit(10)
      .lean();

    const recentResolutionsFormatted = recentResolutions.map((t: any) => {
      const resolutionMinutes = (t.fcr_resolved_at.getTime() - t.created_at.getTime()) / (60 * 1000);
      return {
        ticket_number: t.ticket_number,
        customer_name: t.customer_name || "Unknown",
        category: (t.support_category as any)?.category_name || "Unknown",
        resolved_at: t.fcr_resolved_at,
        resolved_by: (t.assign_to as any)?.name || "Unknown",
        resolution_time_minutes: Math.round(resolutionMinutes),
        customer_satisfied: t.customer_satisfied,
      };
    });

    // Recent conversions (tickets that started as FCR but became complaints)
    const recentConversions = await SupportModel.find({
      $or: [
        { ticket_type: "complaint" }, // Converted tickets
      ],
      "communications.message": /converted from FCR/i,
    })
      .populate("support_category", "category_name")
      .populate("assign_to")
      .sort({ updated_at: -1 })
      .limit(10)
      .lean();

    const recentConversionsFormatted = recentConversions.map((t: any) => {
      const conversionComm = t.communications?.find((c: any) =>
        c.message?.includes("converted from FCR")
      );
      return {
        ticket_number: t.ticket_number,
        customer_name: t.customer_name || "Unknown",
        category: (t.support_category as any)?.category_name || "Unknown",
        converted_at: t.updated_at,
        converted_by: (t.assign_to as any)?.name || "Unknown",
        reason: conversionComm?.message?.replace("Ticket converted from FCR to Complaint. Reason: ", "") || "N/A",
      };
    });

    return {
      period: { start, end },
      summary: {
        total_fcr_tickets: totalFCRTickets,
        resolved_fcr: resolvedFCR,
        converted_to_complaint: convertedToComplaint,
        pending_fcr: pendingFCR,
        fcr_rate: fcrRate,
        avg_resolution_time_minutes: Math.round(avgResolutionTime),
        customer_satisfaction_rate: satisfactionRate,
      },
      trends: {
        vs_previous_period: {
          fcr_rate_change: Math.round(fcrRateChange * 10) / 10,
          volume_change: volumeChange,
          avg_time_change: Math.round(avgTimeChange),
          satisfaction_change: Math.round(satisfactionChange * 10) / 10,
        },
      },
      by_agent: byAgent,
      by_category: byCategory,
      top_resolvers: topResolvers.map((agent) => ({
        agent_id: agent.agent_id,
        agent_name: agent.agent_name,
        resolved_count: agent.resolved_fcr,
        avg_time_minutes: agent.avg_time_minutes,
        satisfaction_rate: agent.satisfaction_rate,
      })),
      recent_resolutions: recentResolutionsFormatted,
      recent_conversions: recentConversionsFormatted,
    };
  } catch (error) {
    console.error("Error getting FCR statistics:", error);
    throw error;
  }
}

/**
 * Get FCR performance metrics for an agent or team
 */
export async function getFCRPerformanceMetrics(
  agentId?: string,
  teamId?: string,
  period: "last_7_days" | "last_30_days" | "this_month" | "last_month" | "custom" = "last_30_days",
  customStart?: Date,
  customEnd?: Date
): Promise<FCRPerformanceMetrics | null> {
  try {
    const { start, end } = getDateRange(period, customStart, customEnd);

    // Build match filter
    const matchFilter: any = {
      ticket_type: "fcr",
      created_at: { $gte: start, $lte: end },
    };

    if (agentId) {
      matchFilter.assign_to = agentId;
    }

    if (teamId) {
      matchFilter.complaint_team = teamId;
    }

    // Get FCR tickets
    const fcrTickets = await SupportModel.find(matchFilter).lean();

    if (fcrTickets.length === 0) {
      return null;
    }

    // Calculate metrics
    const totalHandled = fcrTickets.length;
    const resolvedOnFirstContact = fcrTickets.filter((t: any) =>
      t.status === "resolved" && t.fcr_resolved_at
    ).length;
    const convertedToComplaint = fcrTickets.filter((t: any) =>
      (t as any).ticket_type === "complaint"
    ).length;

    const overallFCRRate = totalHandled > 0
      ? Math.round((resolvedOnFirstContact / totalHandled) * 100)
      : 0;

    // Target FCR rate (typically 30-40%)
    const targetFCRRate = 35;

    // Determine performance status
    let performanceStatus: "excellent" | "good" | "fair" | "poor";
    if (overallFCRRate >= targetFCRRate + 10) {
      performanceStatus = "excellent";
    } else if (overallFCRRate >= targetFCRRate) {
      performanceStatus = "good";
    } else if (overallFCRRate >= targetFCRRate - 10) {
      performanceStatus = "fair";
    } else {
      performanceStatus = "poor";
    }

    // Calculate average resolution time
    const resolvedWithTime = fcrTickets.filter((t: any) => t.fcr_resolved_at);
    const avgResolutionTime = resolvedWithTime.length > 0
      ? resolvedWithTime.reduce((sum: number, t: any) => {
          const minutes = (t.fcr_resolved_at.getTime() - t.created_at.getTime()) / (60 * 1000);
          return sum + minutes;
        }, 0) / resolvedWithTime.length
      : 0;

    // Calculate customer satisfaction
    const withFeedback = fcrTickets.filter((t: any) => t.customer_satisfied !== undefined);
    const positiveFeedback = withFeedback.filter((t: any) => t.customer_satisfied).length;
    const satisfactionRate = withFeedback.length > 0
      ? Math.round((positiveFeedback / withFeedback.length) * 100)
      : 0;

    // Breakdown by time of day
    const hourlyBreakdown = new Map<number, { total: number; resolved: number }>();
    for (let hour = 0; hour < 24; hour++) {
      hourlyBreakdown.set(hour, { total: 0, resolved: 0 });
    }

    for (const ticket of fcrTickets as any[]) {
      const hour = ticket.created_at.getHours();
      const data = hourlyBreakdown.get(hour)!;
      data.total++;
      if (ticket.fcr_resolved_at) {
        data.resolved++;
      }
    }

    const breakdownByTime = Array.from(hourlyBreakdown.entries()).map(([hour, data]) => ({
      hour,
      total: data.total,
      resolved: data.resolved,
      fcr_rate: data.total > 0 ? Math.round((data.resolved / data.total) * 100) : 0,
    }));

    // Breakdown by day of week
    const dayMap = new Map<string, { total: number; resolved: number }>();
    const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    for (const ticket of fcrTickets as any[]) {
      const dayName = dayNames[ticket.created_at.getDay()];
      const existing = dayMap.get(dayName);

      if (!existing) {
        dayMap.set(dayName, { total: 0, resolved: 0 });
      }

      const data = dayMap.get(dayName)!;
      data.total++;
      if (ticket.fcr_resolved_at) {
        data.resolved++;
      }
    }

    const breakdownByDay = Array.from(dayMap.entries()).map(([day, data]) => ({
      day,
      total: data.total,
      resolved: data.resolved,
      fcr_rate: data.total > 0 ? Math.round((data.resolved / data.total) * 100) : 0,
    }));

    return {
      agent_id: agentId,
      team_id: teamId,
      period: { start, end },
      overall_fcr_rate: overallFCRRate,
      target_fcr_rate: targetFCRRate,
      performance_status: performanceStatus,
      total_handled: totalHandled,
      resolved_on_first_contact: resolvedOnFirstContact,
      converted_to_complaint: convertedToComplaint,
      avg_resolution_time_minutes: Math.round(avgResolutionTime),
      customer_satisfaction_rate: satisfactionRate,
      breakdown_by_time: breakdownByTime,
      breakdown_by_day: breakdownByDay,
    };
  } catch (error) {
    console.error("Error getting FCR performance metrics:", error);
    throw error;
  }
}

// ═══════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Get date range for a given period type
 */
function getDateRange(
  period: "all_time" | "today" | "yesterday" | "last_7_days" | "last_30_days" | "this_month" | "last_month" | "this_year" | "custom",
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
    case "all_time":
      start = new Date(0);
      end = now;
      previousStart = new Date(0);
      previousEnd = new Date(0);
      break;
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
      start = new Date(today);
      start.setDate(start.getDate() - 1);
      previousEnd = new Date(start);
      previousEnd.setMilliseconds(previousEnd.getMilliseconds() - 1);
      previousStart = new Date(start);
      previousStart.setDate(previousStart.getDate() - 1);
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

/**
 * Update customer FCR statistics
 */
async function updateCustomerFCRStats(
  customerNumber: string,
  resolved: boolean,
  resolutionMinutes: number,
  satisfied?: boolean
): Promise<void> {
  try {
    const customer = await CustomerModel.findOne({ phone: customerNumber });

    if (!customer) {
      return;
    }

    const updateData: any = {};

    if (resolved) {
      updateData.$inc = {
        "complaint_stats.fcr_count": 1,
      };
    }

    await CustomerModel.findOneAndUpdate(
      { phone: customerNumber },
      updateData,
      { upsert: false }
    );
  } catch (error) {
    console.error("Error updating customer FCR stats:", error);
  }
}
