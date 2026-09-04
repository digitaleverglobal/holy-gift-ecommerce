/**
 * ═══════════════════════════════════════════════════════════════
 * ESCALATION SERVICE V2 - WITH ESCALATION CHAINS
 * ═══════════════════════════════════════════════════════════════
 *
 * This service handles escalation using the new EscalationChain system.
 * Each team has an escalation chain that defines who gets notified at each level.
 */

import { SupportModel } from "../../support/schema/support.schema";
import { AdminModel } from "@/database/models";
import { EscalationChainModel } from "../escalationChain/schema/escalationChain.schema";
import { sendEscalationNotification, getNotificationRecipient } from "./notificationService";

// ═══════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════

export interface EscalationRequestV2 {
  complaint_id: string;
  to_level: number; // 1, 2, or 3
  escalated_by: string; // Admin user ID
  reason: string;
}

export interface EscalationResultV2 {
  success: boolean;
  complaint_id?: string;
  ticket_number?: string;
  from_level?: number;
  to_level?: number;
  escalated_to?: {
    user_id: string;
    user_name: string;
    email: string;
    role: string;
    level_name: string;
  };
  escalated_at?: Date;
  reason?: string;
  error?: string;
}

// ═══════════════════════════════════════════════════════════════
// ESCALATION FUNCTIONS
// ═══════════════════════════════════════════════════════════════

/**
 * Escalate a complaint using the escalation chain system
 */
export async function escalateComplaintV2(
  request: EscalationRequestV2
): Promise<EscalationResultV2> {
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
        error: "Cannot escalate beyond level 3",
      };
    }

    // Get escalation chain for the team
    const escalationChainResult = await EscalationChainModel.findOne({
      team: complaint.complaint_team?._id,
      is_active: true,
    })
      .populate("levels.assigned_to", "name email role")
      .lean();
    const escalationChain = escalationChainResult as any;

    if (!escalationChain) {
      return {
        success: false,
        error: "No active escalation chain configured for this team. Please configure an escalation chain first.",
      };
    }

    // Find the target level in the chain
    const targetLevelConfig = (escalationChain as any).levels.find(
      (l: any) => l.level === targetLevel
    );

    if (!targetLevelConfig) {
      return {
        success: false,
        error: `Level ${targetLevel} not found in escalation chain. Available levels: ${(escalationChain as any).levels.map((l: any) => l.level).join(", ")}`,
      };
    }

    const escalatedToUser = targetLevelConfig.assigned_to;

    // Get escalator details
    const escalator = await AdminModel.findById(request.escalated_by).lean() as any;
    const escalatorName = escalator?.name || "Unknown";

    // Calculate SLA hours remaining if applicable
    let slaHoursRemaining = undefined;
    if (complaint.sla_deadline) {
      const slaDeadline = new Date(complaint.sla_deadline);
      const now = new Date();
      slaHoursRemaining = Math.max(0, (slaDeadline.getTime() - now.getTime()) / (1000 * 60 * 60));
    }

    // Update complaint
    const updateData: any = {
      escalation_level: targetLevel,
      assign_to: escalatedToUser._id,
    };

    // Update priority for escalated complaints
    if (targetLevel >= 2 && complaint.priority !== "high") {
      updateData.priority = "high";
    }

    await SupportModel.findByIdAndUpdate(request.complaint_id, updateData);

    // Send notification to escalation target
    let notificationSent = false;
    try {
      // Get previous assignee for notification
      const previousAssignee = complaint.assign_to
        ? await getNotificationRecipient(complaint.assign_to.toString())
        : null;

      await sendEscalationNotification({
        complaint_id: request.complaint_id,
        ticket_number: complaint.ticket_number || "Unknown",
        customer_name: complaint.customer_name || "Unknown",
        priority: complaint.priority || "medium",
        escalation_reason: request.reason,
        from_level: currentLevel,
        to_level: targetLevel,
        escalated_by: escalatorName,
        escalated_to: {
          user_id: escalatedToUser._id?.toString() || escalatedToUser.toString(),
          user_name: escalatedToUser.name || "Unknown",
          email: targetLevelConfig.email || escalatedToUser.email,
          role: escalatedToUser.role || "admin",
        },
        previous_assignee: previousAssignee || undefined,
      });
      notificationSent = true;
    } catch (notifError) {
      console.error("Failed to send escalation notification:", notifError);
      // Continue with escalation even if notification fails
    }

    // Add to escalation history (NEW)
    await SupportModel.findByIdAndUpdate(request.complaint_id, {
      $push: {
        escalation_history: {
          escalated_at: new Date(),
          from_level: currentLevel,
          to_level: targetLevel,
          escalated_by: request.escalated_by,
          escalated_to: escalatedToUser._id,
          escalated_to_name: escalatedToUser.name,
          escalation_chain: escalationChain._id,
          reason: request.reason,
          notified: notificationSent,
          sla_hours_remaining: slaHoursRemaining,
        },
      },
    });

    // Also add to reassignment history for backwards compatibility
    await SupportModel.findByIdAndUpdate(request.complaint_id, {
      $push: {
        reassignment_history: {
          from: complaint.assign_to,
          to: escalatedToUser._id,
          reassigned_by: request.escalated_by,
          reassigned_at: new Date(),
          reason: `Escalated to Level ${targetLevel}: ${request.reason}`,
        },
      },
    });

    return {
      success: true,
      complaint_id: request.complaint_id,
      ticket_number: complaint.ticket_number,
      from_level: currentLevel,
      to_level: targetLevel,
      escalated_to: {
        user_id: escalatedToUser._id?.toString() || escalatedToUser.toString(),
        user_name: escalatedToUser.name || "Unknown",
        email: targetLevelConfig.email || escalatedToUser.email,
        role: escalatedToUser.role || "admin",
        level_name: targetLevelConfig.name,
      },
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
 * Get escalation target for a complaint at a specific level
 */
export async function getEscalationTargetForComplaint(
  complaintId: string,
  targetLevel: number
): Promise<{
  level: number;
  name: string;
  assigned_to: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  email: string;
  auto_notify_hours: number;
  sla_response_hours: number;
} | null> {
  try {
    const complaint = await SupportModel.findById(complaintId)
      .populate("complaint_team")
      .lean() as any;

    if (!complaint || !complaint.complaint_team) {
      return null;
    }

    const escalationChain = await EscalationChainModel.findOne({
      team: complaint.complaint_team._id,
      is_active: true,
    })
      .populate("levels.assigned_to", "name email role")
      .lean();

    if (!escalationChain) {
      return null;
    }

    const level = (escalationChain as any).levels.find(
      (l: any) => l.level === targetLevel
    );

    if (!level) {
      return null;
    }

    return {
      level: level.level,
      name: level.name,
      assigned_to: level.assigned_to,
      email: level.email,
      auto_notify_hours: level.auto_notify_hours,
      sla_response_hours: level.sla_response_hours,
    };
  } catch (error) {
    console.error("Error getting escalation target:", error);
    return null;
  }
}

/**
 * Get escalation history for a complaint
 */
export async function getEscalationHistory(
  complaintId: string
): Promise<{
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
    sla_hours_remaining?: number;
  }>;
} | null> {
  try {
    const complaint = await SupportModel.findById(complaintId)
      .populate("escalation_history.escalated_by", "name email role")
      .populate("escalation_history.escalated_to", "name email role")
      .lean() as any;

    if (!complaint) {
      return null;
    }

    const escalationHistory = (complaint.escalation_history || []) as any[];

    return {
      ticket_number: complaint.ticket_number,
      escalations: escalationHistory.map((h: any) => ({
        escalated_at: h.escalated_at,
        from_level: h.from_level,
        to_level: h.to_level,
        escalated_by: h.escalated_by?._id?.toString() || h.escalated_by?.toString(),
        escalated_by_name: h.escalated_by?.name || "Unknown",
        escalated_to: h.escalated_to?._id?.toString() || h.escalated_to?.toString(),
        escalated_to_name: h.escalated_to_name || h.escalated_to?.name || "Unknown",
        reason: h.reason,
        sla_hours_remaining: h.sla_hours_remaining,
      })),
    };
  } catch (error) {
    console.error("Error getting escalation history:", error);
    return null;
  }
}
