/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT SLA MONITORING CRON JOB
 * ═══════════════════════════════════════════════════════════════
 *
 * This service handles:
 * 1. Periodic monitoring of SLA compliance
 * 2. Sending warnings at threshold points (50%, 75%, 90%)
 * 3. Detecting SLA breaches
 * 4. Triggering automatic escalations
 * 5. Generating monitoring reports
 *
 * Usage:
 * - Run as a cron job (every 15 minutes recommended)
 * - Can also be triggered manually via API endpoint
 */

import { SupportModel } from "../../support/schema/support.schema";
import { SLAConfigurationModel } from "../../slaConfiguration/schema/slaConfiguration.schema";
import {
  getComplaintSLAStatus,
  getComplaintsNeedingWarnings,
  markWarningSent,
  getAllSLAMonitoring,
} from "./slaService";
import {
  sendBreachNotification,
  sendCriticalWarningNotification,
  sendFirstWarningNotification,
  sendSecondWarningNotification,
  type NotificationRecipient,
} from "./notificationService";

function toRecipient(admin: any): NotificationRecipient | undefined {
  if (!admin) return undefined;
  const userId = admin._id?.toString() || admin.toString?.();
  if (!userId) return undefined;
  return {
    user_id: userId,
    user_name: admin.name || "Unknown",
    email: admin.email || undefined,
    phone: admin.phone || undefined,
    role: admin.role || "admin",
  };
}

function warningData(
  complaint: any,
  status: any,
  warningLevel: "first" | "second" | "critical",
) {
  return {
    complaint_id: complaint._id.toString(),
    ticket_number: complaint.ticket_number || "Unknown",
    customer_name: complaint.customer_name || "Unknown",
    priority: complaint.priority || status.priority || "medium",
    category: status.category || "Unknown",
    warning_level: warningLevel,
    sla_deadline: status.deadline,
    hours_remaining: status.remaining_hours || 0,
    percentage_elapsed: status.percentage_elapsed || 0,
    assigned_agent: toRecipient(complaint.assign_to),
    team_lead: toRecipient(complaint.complaint_team?.team_leader),
  };
}

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface MonitoringJobResult {
  success: boolean;
  timestamp: Date;
  execution_time_ms: number;
  summary: {
    total_complaints_checked: number;
    first_warnings_sent: number;
    second_warnings_sent: number;
    critical_warnings_sent: number;
    breaches_detected: number;
    auto_escalations_triggered: number;
  };
  details: {
    first_warnings: Array<{
      complaint_id: string;
      ticket_number: string;
      agent_id?: string;
      team_id?: string;
    }>;
    second_warnings: Array<{
      complaint_id: string;
      ticket_number: string;
      agent_id?: string;
      team_id?: string;
      team_lead_id?: string;
    }>;
    critical_warnings: Array<{
      complaint_id: string;
      ticket_number: string;
      agent_id?: string;
      team_id?: string;
      team_lead_id?: string;
      manager_id?: string;
    }>;
    breaches: Array<{
      complaint_id: string;
      ticket_number: string;
      hours_overdue: number;
      agent_id?: string;
      team_id?: string;
    }>;
    auto_escalations: Array<{
      complaint_id: string;
      ticket_number: string;
      from_level: number;
      to_level: number;
      escalated_to_id?: string;
    }>;
  };
  errors: string[];
}

// ═══════════════════════════════════════════════════════════════
// MONITORING FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Run the SLA monitoring job
 * This checks all open complaints and sends warnings as needed
 */
export async function runSLAMonitoringJob(): Promise<MonitoringJobResult> {
  const startTime = Date.now();
  const result: MonitoringJobResult = {
    success: false,
    timestamp: new Date(),
    execution_time_ms: 0,
    summary: {
      total_complaints_checked: 0,
      first_warnings_sent: 0,
      second_warnings_sent: 0,
      critical_warnings_sent: 0,
      breaches_detected: 0,
      auto_escalations_triggered: 0,
    },
    details: {
      first_warnings: [],
      second_warnings: [],
      critical_warnings: [],
      breaches: [],
      auto_escalations: [],
    },
    errors: [],
  };

  try {
    // Get all complaints that need warnings
    const complaintsNeedingWarnings = await getComplaintsNeedingWarnings();

    result.summary.total_complaints_checked =
      complaintsNeedingWarnings.firstWarnings.length +
      complaintsNeedingWarnings.secondWarnings.length +
      complaintsNeedingWarnings.criticalWarnings.length +
      complaintsNeedingWarnings.breached.length;

    // Process first warnings (50% threshold)
    for (const complaintId of complaintsNeedingWarnings.firstWarnings) {
      const complaint = (await SupportModel.findById(complaintId)
        .populate("assign_to")
        .populate("complaint_team")
        .lean()) as any;

      if (!complaint) continue;

      const status = await getComplaintSLAStatus(complaintId);
      if (!status) continue;

      const notificationResults = await sendFirstWarningNotification(
        warningData(complaint, status, "first"),
      );
      if (
        !notificationResults.some(
          (notification) =>
            notification.channel === "in-app" && notification.success,
        )
      ) {
        result.errors.push(
          `No recipient received the first SLA warning for ${complaint.ticket_number}`,
        );
        continue;
      }
      await markWarningSent(complaintId, "first");

      result.details.first_warnings.push({
        complaint_id: complaintId,
        ticket_number: complaint.ticket_number,
        agent_id: complaint.assign_to?._id?.toString(),
        team_id: complaint.complaint_team?._id?.toString(),
      });

      result.summary.first_warnings_sent++;
    }

    // Process second warnings (75% threshold)
    for (const complaintId of complaintsNeedingWarnings.secondWarnings) {
      const complaint = (await SupportModel.findById(complaintId)
        .populate("assign_to")
        .populate("complaint_team")
        .populate("complaint_team.team_leader")
        .lean()) as any;

      if (!complaint) continue;

      const status = await getComplaintSLAStatus(complaintId);
      if (!status) continue;

      const notificationResults = await sendSecondWarningNotification(
        warningData(complaint, status, "second"),
      );
      if (
        !notificationResults.some(
          (notification) =>
            notification.channel === "in-app" && notification.success,
        )
      ) {
        result.errors.push(
          `No recipient received the second SLA warning for ${complaint.ticket_number}`,
        );
        continue;
      }
      await markWarningSent(complaintId, "second");

      result.details.second_warnings.push({
        complaint_id: complaintId,
        ticket_number: complaint.ticket_number,
        agent_id: complaint.assign_to?._id?.toString(),
        team_id: complaint.complaint_team?._id?.toString(),
        team_lead_id: complaint.complaint_team?.team_leader?._id?.toString(),
      });

      result.summary.second_warnings_sent++;
    }

    // Process critical warnings (90% threshold)
    for (const complaintId of complaintsNeedingWarnings.criticalWarnings) {
      const complaint = (await SupportModel.findById(complaintId)
        .populate("assign_to")
        .populate("complaint_team")
        .populate("complaint_team.team_leader")
        .lean()) as any;

      if (!complaint) continue;

      const status = await getComplaintSLAStatus(complaintId);
      if (!status) continue;

      const notificationResults = await sendCriticalWarningNotification(
        warningData(complaint, status, "critical"),
      );
      if (
        !notificationResults.some(
          (notification) =>
            notification.channel === "in-app" && notification.success,
        )
      ) {
        result.errors.push(
          `No recipient received the critical SLA warning for ${complaint.ticket_number}`,
        );
        continue;
      }
      await markWarningSent(complaintId, "critical");

      result.details.critical_warnings.push({
        complaint_id: complaintId,
        ticket_number: complaint.ticket_number,
        agent_id: complaint.assign_to?._id?.toString(),
        team_id: complaint.complaint_team?._id?.toString(),
        team_lead_id: complaint.complaint_team?.team_leader?._id?.toString(),
        // manager_id: complaint.complaint_team?.escalation_config?.manager_id,
      });

      result.summary.critical_warnings_sent++;
    }

    // Process breaches
    for (const complaintId of complaintsNeedingWarnings.breached) {
      const complaint = (await SupportModel.findById(complaintId)
        .populate("assign_to")
        .populate("complaint_team")
        .populate("complaint_team.team_leader")
        .lean()) as any;

      if (!complaint) continue;

      const status = await getComplaintSLAStatus(complaintId);
      if (!status) continue;

      // Calculate hours overdue
      const hoursOverdue = status.elapsed_hours
        ? Math.round((status.elapsed_hours - (status.total_hours || 0)) * 10) /
          10
        : 0;

      result.details.breaches.push({
        complaint_id: complaintId,
        ticket_number: complaint.ticket_number,
        hours_overdue: hoursOverdue,
        agent_id: complaint.assign_to?._id?.toString(),
        team_id: complaint.complaint_team?._id?.toString(),
      });

      result.summary.breaches_detected++;

      // Check if auto-escalation should be triggered
      const shouldAutoEscalate = await checkAutoEscalation(complaintId);
      if (shouldAutoEscalate) {
        const escalationResult = await triggerAutoEscalation(complaintId);
        if (escalationResult.success) {
          result.details.auto_escalations.push({
            complaint_id: complaintId,
            ticket_number: complaint.ticket_number,
            from_level: escalationResult.from_level || 0,
            to_level: escalationResult.to_level || 1,
            escalated_to_id: escalationResult.escalated_to_id,
          });
          result.summary.auto_escalations_triggered++;
        }
      }

      const notificationResults = await sendBreachNotification({
        complaint_id: complaintId,
        ticket_number: complaint.ticket_number || "Unknown",
        customer_name: complaint.customer_name || "Unknown",
        priority: complaint.priority || status.priority || "medium",
        category: status.category || "Unknown",
        sla_deadline: status.deadline,
        breach_time: status.current_time,
        hours_overdue: hoursOverdue,
        assigned_agent: toRecipient(complaint.assign_to),
        team_lead: toRecipient(complaint.complaint_team?.team_leader),
      });
      if (
        notificationResults.some(
          (notification) =>
            notification.channel === "in-app" && notification.success,
        )
      ) {
        await SupportModel.findByIdAndUpdate(complaintId, {
          sla_breach_at: status.current_time,
          sla_breach_notified: true,
        });
      } else {
        result.errors.push(
          `No recipient received the SLA breach alert for ${complaint.ticket_number}`,
        );
      }
    }

    result.success = true;
  } catch (error) {
    result.errors.push(
      error instanceof Error
        ? error.message
        : "Unknown error in SLA monitoring job",
    );
  }

  result.execution_time_ms = Date.now() - startTime;
  return result;
}

/**
 * Check if auto-escalation should be triggered for a complaint
 */
async function checkAutoEscalation(complaintId: string): Promise<boolean> {
  try {
    const complaint = (await SupportModel.findById(complaintId).lean()) as any;

    if (!complaint || complaint.ticket_type !== "complaint") {
      return false;
    }

    // Get SLA configuration for this complaint
    const categoryId = complaint.support_category?.toString();
    const priority =
      complaint.priority === "high"
        ? "critical"
        : complaint.priority === "medium"
          ? "urgent"
          : "normal";

    const config = await (SLAConfigurationModel as any).findByCategory(
      categoryId,
      priority,
    );

    if (!config) {
      return false;
    }

    // Check if there's an auto-escalation rule for overdue
    const autoEscalateRule = config.escalation_rules.find(
      (rule: any) => rule.condition === "overdue" && rule.auto_escalate,
    );

    return !!autoEscalateRule;
  } catch (error) {
    console.error("Error checking auto-escalation:", error);
    return false;
  }
}

/**
 * Trigger automatic escalation for a breached complaint
 */
async function triggerAutoEscalation(complaintId: string): Promise<{
  success: boolean;
  from_level?: number;
  to_level?: number;
  escalated_to_id?: string;
}> {
  try {
    const complaint = (await SupportModel.findById(complaintId)
      .populate("complaint_team")
      .lean()) as any;

    if (!complaint || complaint.ticket_type !== "complaint") {
      return { success: false };
    }

    const currentLevel = complaint.escalation_level || 0;
    const newLevel = Math.min(currentLevel + 1, 3);

    // Get team information for escalation
    const team = complaint.complaint_team;
    let escalatedToId: string | undefined;

    if (newLevel === 1 && team?.team_leader) {
      // Escalate to team leader
      escalatedToId = team.team_leader._id?.toString();
    } else if (newLevel === 2) {
      // Escalate to manager (would need to be configured in team)
      escalatedToId = team?.escalation_config?.manager_id;
    } else if (newLevel === 3) {
      // Escalate to director (would need to be configured at system level)
      escalatedToId = team?.escalation_config?.director_id;
    }

    // Update complaint with new escalation level
    await SupportModel.findByIdAndUpdate(complaintId, {
      escalation_level: newLevel,
      priority: "high", // Bump priority on escalation
    });

    // Add to reassignment history
    await SupportModel.findByIdAndUpdate(complaintId, {
      $push: {
        reassignment_history: {
          from: complaint.assign_to,
          to: escalatedToId,
          reassigned_by: null, // System escalation
          reassigned_at: new Date(),
          reason: "Automatic escalation due to SLA breach",
        },
      },
    });

    return {
      success: true,
      from_level: currentLevel,
      to_level: newLevel,
      escalated_to_id: escalatedToId,
    };
  } catch (error) {
    console.error("Error triggering auto-escalation:", error);
    return { success: false };
  }
}

/**
 * Get SLA monitoring summary (for dashboard)
 */
export async function getSLAMonitoringSummary(): Promise<{
  timestamp: Date;
  total_complaints: number;
  on_track: number;
  warning: number;
  critical: number;
  breached: number;
  needs_attention: number;
}> {
  try {
    const report = await getAllSLAMonitoring();

    return {
      timestamp: report.timestamp,
      total_complaints: report.total_complaints,
      on_track: report.on_track,
      warning: report.first_warning + report.second_warning,
      critical: report.critical_warning,
      breached: report.breached,
      needs_attention:
        report.first_warning +
        report.second_warning +
        report.critical_warning +
        report.breached,
    };
  } catch (error) {
    console.error("Error getting SLA monitoring summary:", error);
    return {
      timestamp: new Date(),
      total_complaints: 0,
      on_track: 0,
      warning: 0,
      critical: 0,
      breached: 0,
      needs_attention: 0,
    };
  }
}

/**
 * Manual trigger endpoint handler
 * This allows the monitoring job to be triggered manually via API
 */
export async function manualMonitoringTrigger(): Promise<{
  success: boolean;
  result: MonitoringJobResult;
}> {
  try {
    const result = await runSLAMonitoringJob();
    return {
      success: result.success,
      result,
    };
  } catch (error) {
    return {
      success: false,
      result: {
        success: false,
        timestamp: new Date(),
        execution_time_ms: 0,
        summary: {
          total_complaints_checked: 0,
          first_warnings_sent: 0,
          second_warnings_sent: 0,
          critical_warnings_sent: 0,
          breaches_detected: 0,
          auto_escalations_triggered: 0,
        },
        details: {
          first_warnings: [],
          second_warnings: [],
          critical_warnings: [],
          breaches: [],
          auto_escalations: [],
        },
        errors: [error instanceof Error ? error.message : "Unknown error"],
      },
    };
  }
}
