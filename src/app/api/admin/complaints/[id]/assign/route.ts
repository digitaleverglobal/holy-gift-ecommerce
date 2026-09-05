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
import {
  AuthorizationError,
  NotFoundError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import {
  assignComplaintSchema,
  type AssignComplaintInput,
} from "@/features/admin/support/complaint/validation/complaint.validation";
import { requireAssignComplaint } from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";
import { createNotification } from "@/features/admin/notifications/server/notification-service";
import { getTeamRecipients } from "@/features/admin/support/complaint/services/notificationService";

// ═══════════════════════════════════════════════════════════════
// ASSIGN/REASSIGN COMPLAINT API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/admin/complaints/[id]/assign
 * Assign or reassign a complaint to an agent
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireAssignComplaint();

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { complaint: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot assign complaints at this time.",
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    // Parse and validate request body
    const body = await request.json();
    const assignData: AssignComplaintInput = assignComplaintSchema.parse(body);

    await connectToDatabase();

    // Find the complaint
    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    });

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    // Check if complaint can be assigned
    if (complaint.status === "resolved" || complaint.status === "closed") {
      throw new BadRequestError(
        `Cannot assign a complaint that is ${complaint.status}`,
      );
    }

    const { AdminModel } = await import("@/database/models");
    const { ComplaintTeamModel } = await import(
      "@/features/admin/support/complaintTeam/schema/complaintTeam.schema"
    );

    const previousAssignee = complaint.assign_to;
    const previousTeam = complaint.complaint_team;
    const isReassignment =
      (previousAssignee !== null && previousAssignee !== undefined) ||
      (previousTeam !== null && previousTeam !== undefined);

    // Handle team assignment
    if (assignData.assign_to_team) {
      const team = await ComplaintTeamModel.findById(assignData.assign_to_team);

      if (!team) {
        throw new NotFoundError("Team not found");
      }

      // Track reassignment history if this is a reassignment
      if (isReassignment) {
        complaint.reassignment_history = complaint.reassignment_history || [];
        (complaint.reassignment_history as any).push({
          from: previousAssignee,
          from_team: previousTeam,
          to_team: assignData.assign_to_team,
          reassigned_by: session.user._id,
          reassigned_at: new Date(),
          reason: assignData.reassignment_reason || "Assigned to team by admin",
        });
      }

      // Update complaint with team assignment
      (complaint as any).complaint_team = assignData.assign_to_team;
      (complaint as any).assign_to = null; // Clear agent assignment when assigned to team
      (complaint as any).assign_by = session.user._id;
      complaint.status = "pending"; // Pending agent assignment within team

      await complaint.save();

      // Populate related fields for response
      await complaint.populate([
        { path: "support_category", select: "category_name" },
        { path: "complaint_team", select: "team_name team_code" },
        { path: "assign_to", select: "name email role", strictPopulate: false },
        { path: "assign_by", select: "name email role", strictPopulate: false },
      ]);

      // Log activity
      const userAgent = request.headers.get("user-agent") || "unknown";
      const parser = new UAParser(userAgent);
      const deviceResult = parser.getDevice();
      const device_info = {
        type: deviceResult.type || "unknown",
        brand: deviceResult.vendor || undefined,
        model: deviceResult.model || undefined,
      };

      const ip_address =
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        "unknown";
      let location_info: { city?: string; country?: string } = {};

      if (
        ip_address !== "unknown" &&
        ip_address !== "::1" &&
        ip_address !== "127.0.0.1"
      ) {
        try {
          const response = await axios.get(
            `http://ip-api.com/json/${ip_address}`,
            { timeout: 5000 },
          );
          if (response.data.status === "success") {
            location_info = {
              city: response.data.city || undefined,
              country: response.data.country || undefined,
            };
          }
        } catch (error) {
          console.error("Failed to fetch location info:", error);
        }
      }

      await ActivityLogModel.create({
        user_id: session.user._id,
        role: session.user.role,
        action_type: "assign",
        entity_type: "support-ticket",
        entity_id: complaint._id.toString(),
        description: `${session.user.name} assigned complaint ticket ${complaint.ticket_number} to team ${team.team_name}`,
        ip_address,
        user_agent: userAgent,
        device_info,
        location_info,
        status: "success",
        metadata: {
          ticket_number: complaint.ticket_number,
          ticket_type: "complaint",
          team_id: assignData.assign_to_team,
          team_name: team.team_name,
          reassignment_reason: assignData.reassignment_reason,
        },
      });

      const teamRecipients = await getTeamRecipients(assignData.assign_to_team);
      const teamRecipientIds = [
        ...new Set(teamRecipients.map((recipient) => recipient.user_id)),
      ];
      if (teamRecipientIds.length) {
        await createNotification({
          type: "complaint.team_assigned",
          title: `Complaint assigned to ${team.team_name}: ${complaint.ticket_number}`,
          message: `${session.user.name} assigned this ${complaint.priority || "medium"} priority complaint to your team.`,
          link: `/admin/complaints?search=${encodeURIComponent(complaint.ticket_number || id)}`,
          recipientUserIds: teamRecipientIds,
          entityType: "complaint",
          entityId: complaint._id,
          metadata: {
            ticket_number: complaint.ticket_number,
            event: "team_assigned",
            team_id: assignData.assign_to_team,
          },
        }).catch((error) =>
          console.error(
            "Failed to create complaint team assignment notification:",
            error,
          ),
        );
      }

      revalidatePath("/admin/complaints");
      revalidatePath("/admin/support");

      return createSuccessResponse({
        message: "Complaint assigned to team successfully",
        complaint: complaint.toJSON(),
      });
    }

    // Handle agent assignment
    if (assignData.assign_to_agent) {
      const assignee = await AdminModel.findById(assignData.assign_to_agent);

      if (!assignee) {
        throw new NotFoundError("Agent not found");
      }
      if (!assignee.isActive) {
        throw new BadRequestError(
          "Inactive admins cannot be assigned complaints",
        );
      }

      // Track reassignment history if this is a reassignment
      if (isReassignment) {
        complaint.reassignment_history = complaint.reassignment_history || [];
        (complaint.reassignment_history as any).push({
          from: previousAssignee,
          from_team: previousTeam,
          to: assignData.assign_to_agent,
          reassigned_by: session.user._id,
          reassigned_at: new Date(),
          reason: assignData.reassignment_reason || "Assigned by admin",
        });
      }

      // Update complaint
      (complaint as any).assign_to = assignData.assign_to_agent;
      (complaint as any).assign_by = session.user._id;
      complaint.status = "inprogress";

      // Set first response time if not set
      if (!complaint.first_response_at) {
        complaint.first_response_at = new Date();
      }

      await complaint.save();

      // Populate related fields for response
      await complaint.populate([
        { path: "support_category", select: "category_name" },
        { path: "complaint_team", select: "team_name team_code" },
        { path: "assign_to", select: "name email role", strictPopulate: false },
        { path: "assign_by", select: "name email role", strictPopulate: false },
        {
          path: "reassignment_history.from",
          select: "name email role",
          strictPopulate: false,
        },
        {
          path: "reassignment_history.to",
          select: "name email role",
          strictPopulate: false,
        },
        {
          path: "reassignment_history.reassigned_by",
          select: "name email role",
          strictPopulate: false,
        },
      ]);

      // Log activity
      const userAgent = request.headers.get("user-agent") || "unknown";
      const parser = new UAParser(userAgent);
      const deviceResult = parser.getDevice();
      const device_info = {
        type: deviceResult.type || "unknown",
        brand: deviceResult.vendor || undefined,
        model: deviceResult.model || undefined,
      };

      const ip_address =
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        "unknown";
      let location_info: { city?: string; country?: string } = {};

      if (
        ip_address !== "unknown" &&
        ip_address !== "::1" &&
        ip_address !== "127.0.0.1"
      ) {
        try {
          const response = await axios.get(
            `http://ip-api.com/json/${ip_address}`,
            { timeout: 5000 },
          );
          if (response.data.status === "success") {
            location_info = {
              city: response.data.city || undefined,
              country: response.data.country || undefined,
            };
          }
        } catch (error) {
          console.error("Failed to fetch location info:", error);
        }
      }

      const actionDescription = isReassignment
        ? `${session.user.name} reassigned complaint ticket ${complaint.ticket_number} to ${assignee.name}`
        : `${session.user.name} assigned complaint ticket ${complaint.ticket_number} to ${assignee.name}`;

      await ActivityLogModel.create({
        user_id: session.user._id,
        role: session.user.role,
        action_type: isReassignment ? "reassign" : "assign",
        entity_type: "support-ticket",
        entity_id: complaint._id.toString(),
        description: actionDescription,
        ip_address,
        user_agent: userAgent,
        device_info,
        location_info,
        status: "success",
        metadata: {
          ticket_number: complaint.ticket_number,
          ticket_type: "complaint",
          previous_assignee: previousAssignee?.toString(),
          new_assignee: assignData.assign_to_agent,
          assignee_name: assignee.name,
          reassignment_reason: assignData.reassignment_reason,
        },
      });

      await createNotification({
        type: isReassignment ? "complaint.reassigned" : "complaint.assigned",
        title: `${isReassignment ? "Complaint reassigned" : "New complaint assignment"}: ${complaint.ticket_number}`,
        message: `${session.user.name} ${isReassignment ? "reassigned" : "assigned"} this ${complaint.priority || "medium"} priority complaint to you.`,
        link: `/admin/complaints?search=${encodeURIComponent(complaint.ticket_number || id)}`,
        recipientUserIds: [assignData.assign_to_agent],
        entityType: "complaint",
        entityId: complaint._id,
        metadata: {
          ticket_number: complaint.ticket_number,
          event: isReassignment ? "reassigned" : "assigned",
          assigned_by: session.user._id.toString(),
        },
      }).catch((error) =>
        console.error(
          "Failed to create complaint assignment notification:",
          error,
        ),
      );

      revalidatePath("/admin/complaints");
      revalidatePath("/admin/support");

      return createSuccessResponse({
        message: isReassignment
          ? "Complaint reassigned successfully"
          : "Complaint assigned successfully",
        complaint: complaint.toJSON(),
      });
    } else {
      throw new BadRequestError(
        "Either assign_to_agent or assign_to_team must be provided",
      );
    }
  } catch (error) {
    return handleApiError(error);
  }
}
