import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError, BadRequestError } from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import { escalateComplaintSchema, type EscalateComplaintInput } from "@/features/admin/support/complaint/validation/complaint.validation";
import { escalateComplaintV2 as escalateComplaintService } from "@/features/admin/support/complaint/services/escalationServiceV2";
import { requireEscalateComplaint } from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";

// ═══════════════════════════════════════════════════════════════
// ESCALATE COMPLAINT API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/admin/complaints/[id]/escalate
 * Escalate a complaint to a higher level
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireEscalateComplaint();

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { complaint: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot escalate complaints at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    // Parse and validate request body
    const body = await request.json();
    const escalateData: EscalateComplaintInput = escalateComplaintSchema.parse(body);

    await connectToDatabase();

    // Find the complaint
    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    });

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    // Check if complaint can be escalated
    if (complaint.status === "resolved" || complaint.status === "closed") {
      throw new BadRequestError(
        `Cannot escalate a complaint that is ${complaint.status}`
      );
    }

    // Store previous level for customer stats update
    const previousLevel = complaint.escalation_level || 0;

    // Use the escalation service for the actual escalation logic
    const escalationResult = await escalateComplaintService({
      complaint_id: id,
      to_level: escalateData.escalation_level,
      escalated_by: session.user._id.toString(),
      reason: escalateData.escalation_reason,
    });

    if (!escalationResult.success) {
      throw new BadRequestError(escalationResult.error || "Escalation failed");
    }

    // Add escalation communication to thread
    const updatedComplaint = await SupportModel.findById(id);
    if (!updatedComplaint) {
      throw new NotFoundError("Complaint not found after escalation");
    }

    updatedComplaint.communications = updatedComplaint.communications || [];
    (updatedComplaint.communications as any).push({
      sent_by: session.user._id,
      sender_type: "admin",
      message: `Escalated to Level ${escalateData.escalation_level} (${escalationResult.escalated_to?.level_name || `Level ${escalateData.escalation_level}`}). Assigned to: ${escalationResult.escalated_to?.user_name || "Unknown"}. Reason: ${escalateData.escalation_reason}`,
      attachments: [],
      is_internal: false,
      created_at: new Date(),
    });
    await updatedComplaint.save();

    // Update customer statistics (escalated count)
    const customer = await CustomerModel.findOne({
      phone: complaint.customer_number,
    });

    if (customer && customer.complaint_stats) {
      // Increment escalated count if this is the first escalation
      if (previousLevel === 0 && escalateData.escalation_level > 0) {
        customer.complaint_stats.escalated_complaints += 1;

        // Recalculate risk score
        const stats = customer.complaint_stats;
        const escalationRate =
          stats.total_complaints > 0
            ? (stats.escalated_complaints / stats.total_complaints) * 100
            : 0;
        const breachRate =
          stats.total_complaints > 0
            ? (stats.sla_breach_count / stats.total_complaints) * 100
            : 0;
        const repeatFactor = Math.min(stats.total_complaints * 5, 50);

        customer.risk_score = Math.min(
          Math.round((escalationRate * 0.4 + breachRate * 0.3 + repeatFactor) / 0.8),
          100
        );

        await customer.save();
      }
    }

    // Populate related fields for response
    await updatedComplaint.populate([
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
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    let location_info: { city?: string; country?: string } = {};

    if (
      ip_address !== "unknown" &&
      ip_address !== "::1" &&
      ip_address !== "127.0.0.1"
    ) {
      try {
        const response = await axios.get(
          `http://ip-api.com/json/${ip_address}`,
          { timeout: 5000 }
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
      action_type: "escalate",
      entity_type: "support-ticket",
      entity_id: updatedComplaint!._id.toString(),
      description: `${session.user.name} escalated complaint ticket ${updatedComplaint!.ticket_number} to Level ${escalateData.escalation_level}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        ticket_number: updatedComplaint!.ticket_number,
        ticket_type: "complaint",
        previous_level: previousLevel,
        new_level: escalateData.escalation_level,
        escalation_reason: escalateData.escalation_reason,
      },
    });

    revalidatePath("/admin/complaints");
    revalidatePath("/admin/support");

    return createSuccessResponse({
      message: `Complaint escalated to Level ${escalateData.escalation_level} successfully`,
      complaint: updatedComplaint!.toJSON(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
