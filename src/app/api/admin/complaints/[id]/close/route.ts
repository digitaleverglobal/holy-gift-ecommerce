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
import { z } from "zod";
import { requireCloseComplaint } from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";

// Validation schema for closing a complaint
const closeComplaintSchema = z.object({
  closing_notes: z
    .string()
    .min(1, "Closing notes are required")
    .max(1000, "Closing notes cannot exceed 1000 characters"),
  customer_satisfied: z.boolean().optional(),
});

type CloseComplaintInput = z.infer<typeof closeComplaintSchema>;

// ═══════════════════════════════════════════════════════════════
// CLOSE COMPLAINT API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/admin/complaints/[id]/close
 * Close a complaint ticket (final state)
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
    await requireCloseComplaint();

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { complaint: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot close complaints at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    // Parse and validate request body
    const body = await request.json();
    const closeData: CloseComplaintInput = closeComplaintSchema.parse(body);

    await connectToDatabase();

    // Find the complaint
    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    });

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    // Check if complaint can be closed (must be resolved first)
    if (complaint.status === "closed") {
      throw new BadRequestError("Complaint is already closed");
    }

    if (complaint.status === "pending" || complaint.status === "inprogress") {
      throw new BadRequestError(
        "Cannot close a complaint that is not resolved. Please resolve it first."
      );
    }

    // Update complaint
    complaint.status = "closed";

    // Add closing notes to communications if different from resolution
    complaint.communications = complaint.communications || [];
    (complaint.communications as any).push({
      sent_by: session.user._id,
      sender_type: "admin",
      message: `Ticket Closed: ${closeData.closing_notes}`,
      attachments: [],
      is_internal: false,
      created_at: new Date(),
    });

    // Update customer satisfaction if provided
    if (closeData.customer_satisfied !== undefined) {
      complaint.customer_satisfied = closeData.customer_satisfied;
    }

    await complaint.save();

    // Update customer statistics
    const customer = await CustomerModel.findOne({
      phone: complaint.customer_number,
    });

    if (customer && customer.complaint_history) {
      // Update complaint history
      const historyItem = customer.complaint_history.find(
        (h: any) => h.ticket_number === complaint.ticket_number
      );
      if (historyItem) {
        historyItem.status = "closed";
        historyItem.closed_at = new Date();
      }

      await customer.save();
    }

    // Populate related fields for response
    await complaint.populate([
      { path: "support_category", select: "category_name" },
      { path: "complaint_team", select: "team_name team_code" },
      { path: "assign_to", select: "name email role", strictPopulate: false },
      { path: "assign_by", select: "name email role", strictPopulate: false },
      { path: "completed_by", select: "name email role", strictPopulate: false },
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
      action_type: "update",
      entity_type: "support-ticket",
      entity_id: complaint._id.toString(),
      description: `${session.user.name} closed complaint ticket ${complaint.ticket_number} for ${complaint.customer_name}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        ticket_number: complaint.ticket_number,
        ticket_type: "complaint",
        closing_notes: closeData.closing_notes,
        customer_satisfied: closeData.customer_satisfied,
      },
    });

    revalidatePath("/admin/complaints");
    revalidatePath("/admin/support");

    return createSuccessResponse({
      message: "Complaint closed successfully",
      complaint: complaint.toJSON(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
