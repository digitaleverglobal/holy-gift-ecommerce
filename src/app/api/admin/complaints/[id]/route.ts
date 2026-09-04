import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { requireEditComplaint, requireDeleteComplaint } from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";
import { sendEscalationNotification, getNotificationRecipient } from "@/features/admin/support/complaint/services/notificationService";
import { EscalationChainModel } from "@/features/admin/support/complaint/escalationChain/schema/escalationChain.schema";

// ═══════════════════════════════════════════════════════════════
// COMPLAINT DETAIL API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/admin/complaints/[id]
 * Get a single complaint by ID
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { complaint: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot fetch complaints at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    await connectToDatabase();

    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    })
      .populate("support_category", "category_name")
      .populate("complaint_team", "_id team_name team_code specialization sla_config")
      .populate({
        path: "assign_to",
        select: "name email role",
        strictPopulate: false,
      })
      .populate({
        path: "assign_by",
        select: "name email role",
        strictPopulate: false,
      })
      .populate({
        path: "completed_by",
        select: "name email role",
        strictPopulate: false,
      })
      .populate({
        path: "reassignment_history.from",
        select: "name email role",
        strictPopulate: false,
      })
      .populate({
        path: "reassignment_history.to",
        select: "name email role",
        strictPopulate: false,
      })
      .populate({
        path: "reassignment_history.reassigned_by",
        select: "name email role",
        strictPopulate: false,
      })
      .populate({
        path: "communications.sent_by",
        select: "name email role",
        strictPopulate: false,
      })
      .lean();

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    // Check if SLA is breached
    const now = new Date();
    const isSlaBreached =
      complaint.sla_deadline &&
      new Date(complaint.sla_deadline) < now &&
      ["pending", "inprogress"].includes(complaint.status || "");

    // Calculate SLA percentage remaining
    let slaPercentageRemaining = 100;
    if (complaint.created_at && complaint.sla_deadline) {
      const createdAt = new Date(complaint.created_at);
      const slaDeadline = new Date(complaint.sla_deadline);
      const totalDuration = slaDeadline.getTime() - createdAt.getTime();
      const elapsed = now.getTime() - createdAt.getTime();
      slaPercentageRemaining = Math.max(
        0,
        Math.min(100, ((totalDuration - elapsed) / totalDuration) * 100)
      );
    }

    return createSuccessResponse({
      complaint: {
        id: complaint._id,
        ...complaint,
        _id: undefined,
        sla_breached: isSlaBreached,
        sla_percentage_remaining: Math.round(slaPercentageRemaining),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/admin/complaints/[id]
 * Update a complaint
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireEditComplaint();

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { complaint: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot update complaints at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    const body = await request.json();

    if (body.status && !["pending", "inprogress"].includes(body.status)) {
      throw new BadRequestError(
        "Use the resolve or close action to complete a complaint"
      );
    }
    if (body.escalation_level !== undefined) {
      throw new BadRequestError(
        "Use the escalation action so the reason and audit history are recorded"
      );
    }

    await connectToDatabase();

    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    });

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    // Store previous escalation level for comparison
    const previousEscalationLevel = complaint.escalation_level || 0;
    const newEscalationLevel = body.escalation_level !== undefined ? body.escalation_level : previousEscalationLevel;

    // Allowed fields to update
    const allowedUpdates = [
      "title",
      "description",
      "priority",
      "sla_priority",
      "customer_satisfied",
      "customer_feedback",
      "notes",
      "status",
    ];

    // If complaint_team is being updated, recalculate SLA
    const targetTeamId = body.complaint_team || complaint.complaint_team?.toString();
    if (
      targetTeamId &&
      (targetTeamId !== complaint.complaint_team?.toString() ||
        (body.sla_priority && body.sla_priority !== complaint.sla_priority))
    ) {
      const { ComplaintTeamModel } = await import(
        "@/features/admin/support/complaintTeam/schema/complaintTeam.schema"
      );
      const team = await ComplaintTeamModel.findOne({
        _id: targetTeamId,
        status: "active",
      });

      if (!team) {
        throw new NotFoundError("Complaint team not found or inactive");
      }

      const slaHours =
        team.sla_config[
          `${body.sla_priority || complaint.sla_priority}_hours` as keyof typeof team.sla_config
        ] || 72;
      complaint.sla_deadline = new Date(Date.now() + slaHours * 60 * 60 * 1000);
      complaint.complaint_team = targetTeamId;
    }

    // Apply updates
    for (const field of allowedUpdates) {
      if (body[field] !== undefined) {
        (complaint as any)[field] = body[field];
      }
    }

    await complaint.save();

    // ═══════════════════════════════════════════════════════════════
    // 🔔 SEND ESCALATION NOTIFICATION IF LEVEL CHANGED
    // ═══════════════════════════════════════════════════════════════
    if (newEscalationLevel !== previousEscalationLevel && newEscalationLevel > 0) {
      try {
        // Get the escalation chain for this complaint's team
        const escalationChain = await EscalationChainModel.findOne({
          team: complaint.complaint_team,
          is_active: true,
        }).populate("levels.assigned_to");

        if (escalationChain) {
          // Find the escalation level config
          const levelConfig = (escalationChain as any).levels?.find(
            (l: any) => l.level === newEscalationLevel
          );

          if (levelConfig?.assigned_to) {
            const assignedTo = levelConfig.assigned_to;
            const escalatedToRecipient = await getNotificationRecipient(assignedTo._id);

            // Get previous assignee if exists
            let previousAssigneeRecipient = null;
            if (complaint.assign_to) {
              previousAssigneeRecipient = await getNotificationRecipient(
                complaint.assign_to as any
              );
            }

            // Send escalation notification
            await sendEscalationNotification({
              complaint_id: complaint._id.toString(),
              ticket_number: complaint.ticket_number,
              customer_name: complaint.customer_name,
              priority: complaint.priority || "medium",
              escalation_reason: "Manual escalation by admin",
              from_level: previousEscalationLevel,
              to_level: newEscalationLevel,
              escalated_by: session.user.name || "Unknown admin",
              escalated_to: escalatedToRecipient || {
                user_id: assignedTo._id.toString(),
                user_name: assignedTo.name,
                email: assignedTo.email,
                role: assignedTo.role,
              },
              previous_assignee: previousAssigneeRecipient || undefined,
            });

            // Update the assign_to to the escalation level assignee
            complaint.assign_to = assignedTo._id;
            await complaint.save();
          }
        }
      } catch (notificationError) {
        console.error("Failed to send escalation notification:", notificationError);
        // Don't fail the request if notification fails
      }
    }

    await complaint.populate([
      { path: "support_category", select: "category_name" },
      { path: "complaint_team", select: "team_name team_code" },
      { path: "assign_to", select: "name email role", strictPopulate: false },
      { path: "assign_by", select: "name email role", strictPopulate: false },
    ]);

    return createSuccessResponse({
      message: "Complaint updated successfully",
      complaint: complaint.toJSON(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/admin/complaints/[id]
 * Delete a complaint (soft delete by changing status)
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireDeleteComplaint();

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { complaint: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot delete complaints at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    await connectToDatabase();

    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    });

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    // Only allow deletion of pending or resolved complaints
    if (complaint.status === "inprogress") {
      throw new Error("Cannot delete a complaint that is currently in progress");
    }

    // Store ticket info before deletion
    const ticketNumber = complaint.ticket_number;
    const customerNumber = complaint.customer_number;
    const complaintStatus = complaint.status; // Store status before deletion

    // Delete the complaint
    await SupportModel.deleteOne({ _id: id });

    // Update customer stats
    const { CustomerModel } = await import(
      "@/features/admin/customer/schema/customerSchema"
    );
    const customer = await CustomerModel.findOne({ phone: customerNumber });

    if (customer && customer.complaint_stats) {
      customer.complaint_stats.total_complaints = Math.max(
        0,
        customer.complaint_stats.total_complaints - 1
      );

      // Use string comparison to avoid type narrowing issues
      const statusStr = String(complaintStatus);
      if (statusStr === "pending" || statusStr === "inprogress") {
        customer.complaint_stats.open_complaints = Math.max(
          0,
          customer.complaint_stats.open_complaints - 1
        );
      } else if (statusStr === "resolved") {
        customer.complaint_stats.resolved_complaints = Math.max(
          0,
          customer.complaint_stats.resolved_complaints - 1
        );
      }

      // Remove from history
      customer.complaint_history = customer.complaint_history.filter(
        (h: any) => h.ticket_number !== ticketNumber
      );

      await customer.save();
    }

    return createSuccessResponse({
      message: "Complaint deleted successfully",
      ticket_number: ticketNumber,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
