/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT SLA SERVICE
 * ═══════════════════════════════════════════════════════════════
 *
 * This service handles:
 * 1. SLA deadline calculation for complaints
 * 2. SLA status monitoring (on track, warning, at risk, breached)
 * 3. Warning threshold calculations
 * 4. Business hours support
 * 5. SLA compliance tracking
 */

import { SupportModel } from "../../support/schema/support.schema";
import { SLAConfigurationModel } from "../../slaConfiguration/schema/slaConfiguration.schema";
import { ISLAConfiguration, ISLARule } from "../../slaConfiguration/types/slaConfiguration.types";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface SLADeadlineResult {
  success: boolean;
  deadline?: Date;
  response_deadline?: Date;
  sla_rule?: ISLARule;
  config_id?: string;
  error?: string;
}

export interface SLAStatusInfo {
  complaint_id: string;
  ticket_number: string;
  status: "on_track" | "first_warning" | "second_warning" | "critical_warning" | "breached";
  deadline: Date;
  response_deadline?: Date;
  created_at: Date;
  current_time: Date;
  remaining_hours?: number;
  elapsed_hours?: number;
  total_hours?: number;
  percentage_elapsed?: number;
  percentage_remaining?: number;
  priority: "critical" | "urgent" | "normal";
  category: string;
  warning_thresholds?: {
    first_warning: number;
    second_warning: number;
    critical_warning: number;
  };
  warnings_sent: {
    first: boolean;
    second: boolean;
    critical: boolean;
  };
}

export interface SLAMonitoringReport {
  timestamp: Date;
  total_complaints: number;
  on_track: number;
  first_warning: number;
  second_warning: number;
  critical_warning: number;
  breached: number;
  no_sla: number;
  details: SLAStatusInfo[];
}

export interface SLAComplianceMetrics {
  total_complaints: number;
  complaints_with_sla: number;
  complaints_within_sla: number;
  complaints_breached_sla: number;
  compliance_percentage: number;
  average_resolution_time_hours: number;
  by_priority: {
    critical: { total: number; within_sla: number; breached: number; avg_time: number };
    urgent: { total: number; within_sla: number; breached: number; avg_time: number };
    normal: { total: number; within_sla: number; breached: number; avg_time: number };
  };
  by_category: Array<{
    category_id: string;
    category_name: string;
    total: number;
    within_sla: number;
    breached: number;
    avg_time: number;
  }>;
}

// ═══════════════════════════════════════════════════════════════
// BUSINESS HOURS UTILITIES
// ═══════════════════════════════════════════════════════════════

/**
 * Parse time string "HH:mm" to minutes since midnight
 */
function parseTimeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}

/**
 * Check if a given date is within working hours
 */
function isWithinWorkingHours(date: Date, workingHours: ISLAConfiguration["working_hours"]): boolean {
  const dayOfWeek = date.getDay(); // 0 = Sunday, 6 = Saturday

  // Check if day is in working days
  if (!workingHours.working_days.includes(dayOfWeek)) {
    return false;
  }

  // Check if time is within working hours
  const currentMinutes = date.getHours() * 60 + date.getMinutes();
  const startMinutes = parseTimeToMinutes(workingHours.start);
  const endMinutes = parseTimeToMinutes(workingHours.end);

  return currentMinutes >= startMinutes && currentMinutes < endMinutes;
}

/**
 * Calculate business hours between two dates
 */
function calculateBusinessHours(
  start: Date,
  end: Date,
  workingHours: ISLAConfiguration["working_hours"]
): number {
  let totalMinutes = 0;
  let current = new Date(start);

  while (current < end) {
    if (isWithinWorkingHours(current, workingHours)) {
      totalMinutes += 1; // Add 1 minute
    }
    current = new Date(current.getTime() + 60 * 1000); // Move to next minute
  }

  return totalMinutes / 60; // Convert to hours
}

/**
 * Add business hours to a date
 */
function addBusinessHours(
  start: Date,
  hoursToAdd: number,
  workingHours: ISLAConfiguration["working_hours"]
): Date {
  let hoursRemaining = hoursToAdd;
  let current = new Date(start);

  while (hoursRemaining > 0) {
    current = new Date(current.getTime() + 60 * 1000); // Add 1 minute

    if (isWithinWorkingHours(current, workingHours)) {
      hoursRemaining -= 1 / 60; // Subtract 1 minute in hours
    }
  }

  return current;
}

// ═══════════════════════════════════════════════════════════════
// SLA DEADLINE CALCULATION
// ═══════════════════════════════════════════════════════════════

/**
 * Calculate SLA deadline for a complaint
 * This uses the SLA configuration to determine the deadline based on category and priority
 */
export async function calculateSLADeadline(
  categoryId: string,
  priority: "critical" | "urgent" | "normal",
  startDate: Date = new Date()
): Promise<SLADeadlineResult> {
  try {
    // Find SLA configuration for this category and priority
    const config = await (SLAConfigurationModel as any).findByCategory(categoryId, priority);

    if (!config) {
      // Return default deadline if no configuration found
      return {
        success: true,
        deadline: new Date(startDate.getTime() + 72 * 60 * 60 * 1000), // 72 hours default
        response_deadline: new Date(startDate.getTime() + 24 * 60 * 60 * 1000), // 24 hours default
        error: "No SLA configuration found, using default 72 hours",
      };
    }

    // Find the matching SLA rule
    const slaRule = config.sla_rules.find(
      (rule:any) =>
        rule.complaint_category.toString() === categoryId &&
        rule.priority === priority
    );

    if (!slaRule) {
      return {
        success: false,
        error: "No matching SLA rule found for category and priority",
      };
    }

    let deadline: Date;
    let responseDeadline: Date;

    if (slaRule.working_hours_only) {
      // Calculate using business hours
      deadline = addBusinessHours(startDate, slaRule.resolution_time_hours, config.working_hours);
      responseDeadline = addBusinessHours(startDate, slaRule.response_time_hours, config.working_hours);
    } else {
      // Calculate using continuous hours (24/7)
      deadline = new Date(startDate.getTime() + slaRule.resolution_time_hours * 60 * 60 * 1000);
      responseDeadline = new Date(startDate.getTime() + slaRule.response_time_hours * 60 * 60 * 1000);
    }

    return {
      success: true,
      deadline,
      response_deadline: responseDeadline,
      sla_rule: slaRule,
      config_id: config._id.toString(),
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error calculating SLA deadline",
    };
  }
}

/**
 * Set SLA deadline for a complaint (used when creating or updating)
 */
export async function setComplaintSLADeadline(
  complaintId: string
): Promise<SLADeadlineResult> {
  try {
    const complaint = await SupportModel.findById(complaintId)
      .populate("support_category")
      .lean();

    if (!complaint) {
      return {
        success: false,
        error: "Complaint not found",
      };
    }

    if (complaint.ticket_type !== "complaint") {
      return {
        success: false,
        error: "Ticket is not a complaint",
      };
    }

    const categoryId = (complaint as any).support_category?._id?.toString();
    const priority = complaint.priority === "high" ? "critical" :
                    complaint.priority === "medium" ? "urgent" : "normal";

    if (!categoryId) {
      return {
        success: false,
        error: "Complaint has no category assigned",
      };
    }

    const result = await calculateSLADeadline(
      categoryId,
      priority,
      complaint.created_at as Date
    );

    if (result.success && result.deadline) {
      // Update complaint with SLA deadline
      await SupportModel.findByIdAndUpdate(complaintId, {
        sla_deadline: result.deadline,
        sla_response_deadline: result.response_deadline,
      });

      return result;
    }

    return result;
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error setting complaint SLA deadline",
    };
  }
}

// ═══════════════════════════════════════════════════════════════
// SLA STATUS CALCULATION
// ═══════════════════════════════════════════════════════════════

/**
 * Get SLA status for a single complaint
 */
export async function getComplaintSLAStatus(
  complaintId: string
): Promise<SLAStatusInfo | null> {
  try {
    const complaint = await SupportModel.findById(complaintId)
      .populate("support_category")
      .lean();

    if (!complaint || complaint.ticket_type !== "complaint") {
      return null;
    }

    const currentTime = new Date();
    const slaDeadline = complaint.sla_deadline as Date;
    const responseDeadline = complaint.sla_response_deadline as Date;
    const createdAt = complaint.created_at as Date;

    if (!slaDeadline) {
      return null;
    }

    // Get SLA configuration for warning thresholds
    const categoryId = (complaint as any).support_category?._id?.toString();
    const priority = complaint.priority === "high" ? "critical" :
                    complaint.priority === "medium" ? "urgent" : "normal";

    const config = await (SLAConfigurationModel as any).findByCategory(categoryId, priority);

    const warningThresholds = config?.warning_thresholds || {
      first_warning: 50,
      second_warning: 75,
      critical_warning: 90,
    };

    // Calculate time values
    const totalMs = slaDeadline.getTime() - createdAt.getTime();
    const elapsedMs = currentTime.getTime() - createdAt.getTime();
    const remainingMs = slaDeadline.getTime() - currentTime.getTime();

    const totalHours = totalMs / (60 * 60 * 1000);
    const elapsedHours = elapsedMs / (60 * 60 * 1000);
    const remainingHours = remainingMs / (60 * 60 * 1000);

    const percentageElapsed = Math.max(0, Math.min(100, (elapsedMs / totalMs) * 100));
    const percentageRemaining = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));

    // Determine status
    let status: SLAStatusInfo["status"];

    if (currentTime > slaDeadline) {
      status = "breached";
    } else if (percentageElapsed >= warningThresholds.critical_warning) {
      status = "critical_warning";
    } else if (percentageElapsed >= warningThresholds.second_warning) {
      status = "second_warning";
    } else if (percentageElapsed >= warningThresholds.first_warning) {
      status = "first_warning";
    } else {
      status = "on_track";
    }

    // Check which warnings have been sent
    const warnings_sent = {
      first: complaint.sla_warning_first_sent || false,
      second: complaint.sla_warning_second_sent || false,
      critical: complaint.sla_warning_critical_sent || false,
    };

    return {
      complaint_id: complaint._id.toString(),
      ticket_number: complaint.ticket_number,
      status,
      deadline: slaDeadline,
      response_deadline: responseDeadline,
      created_at: createdAt,
      current_time: currentTime,
      remaining_hours: status === "breached" ? undefined : Math.max(0, remainingHours),
      elapsed_hours: Math.max(0, elapsedHours),
      total_hours: totalHours,
      percentage_elapsed: Math.round(percentageElapsed * 10) / 10,
      percentage_remaining: Math.round(percentageRemaining * 10) / 10,
      priority,
      category: (complaint as any).support_category?.category_name || "Unknown",
      warning_thresholds: warningThresholds,
      warnings_sent,
    };
  } catch (error) {
    console.error("Error getting complaint SLA status:", error);
    return null;
  }
}

/**
 * Get SLA status for all open complaints
 */
export async function getAllSLAMonitoring(
  filters?: {
    team_id?: string;
    agent_id?: string;
    priority?: string;
    status?: string;
  }
): Promise<SLAMonitoringReport> {
  try {
    const now = new Date();

    // Build match filter
    const matchFilter: any = {
      ticket_type: "complaint",
      status: { $in: ["pending", "inprogress"] },
    };

    if (filters?.team_id) {
      matchFilter.complaint_team = filters.team_id;
    }

    if (filters?.agent_id) {
      matchFilter.assign_to = filters.agent_id;
    }

    if (filters?.priority) {
      matchFilter.priority = filters.priority;
    }

    if (filters?.status) {
      matchFilter.status = filters.status;
    }

    // Get all complaints with SLA deadlines
    const complaints = await SupportModel.find(matchFilter)
      .populate("support_category")
      .populate("complaint_team")
      .populate("assign_to")
      .lean();

    const details: SLAStatusInfo[] = [];
    const counts = {
      total_complaints: complaints.length,
      on_track: 0,
      first_warning: 0,
      second_warning: 0,
      critical_warning: 0,
      breached: 0,
      no_sla: 0,
    };

    for (const complaint of complaints as any[]) {
      if (!complaint.sla_deadline) {
        counts.no_sla++;
        continue;
      }

      const status = await getComplaintSLAStatus(complaint._id.toString());
      if (status) {
        details.push(status);
        counts[status.status]++;
      }
    }

    return {
      timestamp: now,
      ...counts,
      details,
    };
  } catch (error) {
    console.error("Error getting SLA monitoring report:", error);
    return {
      timestamp: new Date(),
      total_complaints: 0,
      on_track: 0,
      first_warning: 0,
      second_warning: 0,
      critical_warning: 0,
      breached: 0,
      no_sla: 0,
      details: [],
    };
  }
}

/**
 * Get complaints that need SLA warnings sent
 */
export async function getComplaintsNeedingWarnings(): Promise<{
  firstWarnings: string[];
  secondWarnings: string[];
  criticalWarnings: string[];
  breached: string[];
}> {
  try {
    const monitoring = await getAllSLAMonitoring();

    const firstWarnings: string[] = [];
    const secondWarnings: string[] = [];
    const criticalWarnings: string[] = [];
    const breached: string[] = [];

    for (const detail of monitoring.details) {
      switch (detail.status) {
        case "first_warning":
          if (!detail.warnings_sent.first) {
            firstWarnings.push(detail.complaint_id);
          }
          break;
        case "second_warning":
          if (!detail.warnings_sent.second) {
            secondWarnings.push(detail.complaint_id);
          }
          break;
        case "critical_warning":
          if (!detail.warnings_sent.critical) {
            criticalWarnings.push(detail.complaint_id);
          }
          break;
        case "breached":
          if (!detail.warnings_sent.critical) {
            breached.push(detail.complaint_id);
          }
          break;
      }
    }

    return {
      firstWarnings,
      secondWarnings,
      criticalWarnings,
      breached,
    };
  } catch (error) {
    console.error("Error getting complaints needing warnings:", error);
    return {
      firstWarnings: [],
      secondWarnings: [],
      criticalWarnings: [],
      breached: [],
    };
  }
}

/**
 * Mark SLA warning as sent for a complaint
 */
export async function markWarningSent(
  complaintId: string,
  warningLevel: "first" | "second" | "critical"
): Promise<boolean> {
  try {
    const update: any = {};

    switch (warningLevel) {
      case "first":
        update.sla_warning_first_sent = true;
        break;
      case "second":
        update.sla_warning_second_sent = true;
        break;
      case "critical":
        update.sla_warning_critical_sent = true;
        update.sla_breach_notified = true;
        break;
    }

    await SupportModel.findByIdAndUpdate(complaintId, update);
    return true;
  } catch (error) {
    console.error("Error marking warning sent:", error);
    return false;
  }
}

// ═══════════════════════════════════════════════════════════════
// SLA COMPLIANCE METRICS
// ═══════════════════════════════════════════════════════════════

/**
 * Calculate SLA compliance metrics for a date range
 */
export async function calculateSLACompliance(
  startDate: Date,
  endDate: Date,
  filters?: {
    team_id?: string;
    agent_id?: string;
    category_id?: string;
  }
): Promise<SLAComplianceMetrics> {
  try {
    // Build match filter
    const matchFilter: any = {
      ticket_type: "complaint",
      created_at: { $gte: startDate, $lte: endDate },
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

    // Get all complaints in date range
    const complaints = await SupportModel.find(matchFilter)
      .populate("support_category")
      .lean();

    const withSLA = complaints.filter((c: any) => c.sla_deadline);
    const withinSLA = withSLA.filter((c: any) => {
      const resolvedAt = c.resolved_at || c.completed_at;
      return resolvedAt && (resolvedAt as Date) <= (c.sla_deadline as Date);
    });
    const breachedSLA = withSLA.filter((c: any) => {
      const resolvedAt = c.resolved_at || c.completed_at;
      return !resolvedAt || (resolvedAt as Date) > (c.sla_deadline as Date);
    });

    // Calculate by priority
    const byPriority = {
      critical: { total: 0, within_sla: 0, breached: 0, avg_time: 0 },
      urgent: { total: 0, within_sla: 0, breached: 0, avg_time: 0 },
      normal: { total: 0, within_sla: 0, breached: 0, avg_time: 0 },
    };

    const priorityTimes: { [key: string]: number[] } = {
      critical: [],
      urgent: [],
      normal: [],
    };

    for (const complaint of withSLA as any[]) {
      const priority: "critical" | "urgent" | "normal" = complaint.priority === "high" ? "critical" :
                      complaint.priority === "medium" ? "urgent" : "normal";
      const resolvedAt = complaint.resolved_at || complaint.completed_at;
      const isWithinSLA = resolvedAt && resolvedAt <= complaint.sla_deadline;

      byPriority[priority].total++;
      if (isWithinSLA) {
        byPriority[priority].within_sla++;
      } else {
        byPriority[priority].breached++;
      }

      if (resolvedAt) {
        const hours = (resolvedAt.getTime() - complaint.created_at.getTime()) / (60 * 60 * 1000);
        priorityTimes[priority].push(hours);
      }
    }

    // Calculate average times
    for (const priority of ["critical", "urgent", "normal"] as const) {
      const times = priorityTimes[priority];
      byPriority[priority].avg_time = times.length > 0
        ? Math.round((times.reduce((a, b) => a + b, 0) / times.length) * 10) / 10
        : 0;
    }

    // Calculate by category
    const categoryMap = new Map<string, {
      category_id: string;
      category_name: string;
      total: number;
      within_sla: number;
      breached: number;
      times: number[];
    }>();

    for (const complaint of withSLA as any[]) {
      const categoryId = (complaint as any).support_category?._id?.toString() || "unknown";
      const categoryName = (complaint as any).support_category?.category_name || "Unknown";

      if (!categoryMap.has(categoryId)) {
        categoryMap.set(categoryId, {
          category_id: categoryId,
          category_name: categoryName,
          total: 0,
          within_sla: 0,
          breached: 0,
          times: [],
        });
      }

      const cat = categoryMap.get(categoryId)!;
      const resolvedAt = complaint.resolved_at || complaint.completed_at;
      const isWithinSLA = resolvedAt && resolvedAt <= complaint.sla_deadline;

      cat.total++;
      if (isWithinSLA) {
        cat.within_sla++;
      } else {
        cat.breached++;
      }

      if (resolvedAt) {
        const hours = (resolvedAt.getTime() - complaint.created_at.getTime()) / (60 * 60 * 1000);
        cat.times.push(hours);
      }
    }

    const byCategory = Array.from(categoryMap.values()).map((cat) => ({
      category_id: cat.category_id,
      category_name: cat.category_name,
      total: cat.total,
      within_sla: cat.within_sla,
      breached: cat.breached,
      avg_time: cat.times.length > 0
        ? Math.round((cat.times.reduce((a, b) => a + b, 0) / cat.times.length) * 10) / 10
        : 0,
    }));

    // Calculate overall average resolution time
    const allTimes = withSLA
      .map((c: any) => {
        const resolvedAt = c.resolved_at || c.completed_at;
        return resolvedAt ? (resolvedAt.getTime() - (c.created_at as Date).getTime()) / (60 * 60 * 1000) : 0;
      })
      .filter((t) => t > 0);

    const averageResolutionTime = allTimes.length > 0
      ? Math.round((allTimes.reduce((a, b) => a + b, 0) / allTimes.length) * 10) / 10
      : 0;

    return {
      total_complaints: complaints.length,
      complaints_with_sla: withSLA.length,
      complaints_within_sla: withinSLA.length,
      complaints_breached_sla: breachedSLA.length,
      compliance_percentage: withSLA.length > 0
        ? Math.round((withinSLA.length / withSLA.length) * 100)
        : 0,
      average_resolution_time_hours: averageResolutionTime,
      by_priority: byPriority,
      by_category: byCategory,
    };
  } catch (error) {
    console.error("Error calculating SLA compliance:", error);
    return {
      total_complaints: 0,
      complaints_with_sla: 0,
      complaints_within_sla: 0,
      complaints_breached_sla: 0,
      compliance_percentage: 0,
      average_resolution_time_hours: 0,
      by_priority: {
        critical: { total: 0, within_sla: 0, breached: 0, avg_time: 0 },
        urgent: { total: 0, within_sla: 0, breached: 0, avg_time: 0 },
        normal: { total: 0, within_sla: 0, breached: 0, avg_time: 0 },
      },
      by_category: [],
    };
  }
}
