/**
 * ═══════════════════════════════════════════════════════════════
 * FCR TICKET DETAIL & DELETE API ENDPOINT
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/fcr/[id] - Get a single FCR ticket by ID
 * PUT /api/admin/fcr/[id] - Update an FCR ticket
 * DELETE /api/admin/fcr/[id] - Delete an FCR ticket
 */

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
import { canManageFCR, canDeleteFCR } from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";

/**
 * GET /api/admin/fcr/[id]
 * Get a single FCR ticket by ID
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

    // Permission check
    if (!(await canManageFCR())) {
      throw new AuthorizationError("You don't have permission to view FCR tickets");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { ticket: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot fetch FCR tickets at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid FCR ticket ID format");
    }

    await connectToDatabase();

    const ticket = await SupportModel.findOne({
      _id: id,
      ticket_type: "fcr",
    })
      .populate("support_category", "category_name")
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
      .lean();

    if (!ticket) {
      throw new NotFoundError("FCR ticket not found");
    }

    // Calculate resolution time if resolved
    let resolutionTimeMinutes = null;
    if (ticket.status === "resolved" && ticket.fcr_resolved_at && ticket.created_at) {
      const resolved = new Date(ticket.fcr_resolved_at);
      const created = new Date(ticket.created_at);
      resolutionTimeMinutes = Math.floor((resolved.getTime() - created.getTime()) / (1000 * 60));
    }

    return createSuccessResponse({
      ticket: {
        id: ticket._id,
        ...ticket,
        _id: undefined,
        resolution_time_minutes: resolutionTimeMinutes,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/admin/fcr/[id]
 * Update an FCR ticket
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
    if (!(await canManageFCR())) {
      throw new AuthorizationError("You don't have permission to update FCR tickets");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { ticket: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot update FCR tickets at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid FCR ticket ID format");
    }

    const body = await request.json();

    await connectToDatabase();

    const ticket = await SupportModel.findOne({
      _id: id,
      ticket_type: "fcr",
    });

    if (!ticket) {
      throw new NotFoundError("FCR ticket not found");
    }

    // Allowed fields to update
    const allowedUpdates = [
      "title",
      "description",
      "priority",
      "customer_satisfied",
      "customer_feedback",
      "notes",
      "status",
      "assign_to",
    ];

    // If status is being changed to resolved, set fcr_resolved_at and completed_by
    if (body.status === "resolved" && ticket.status !== "resolved") {
      ticket.fcr_resolved_at = new Date();
      ticket.completed_by = session.user._id;
    }

    // Apply updates
    for (const field of allowedUpdates) {
      if (body[field] !== undefined) {
        (ticket as any)[field] = body[field];
      }
    }

    await ticket.save();

    await ticket.populate([
      { path: "support_category", select: "category_name" },
      { path: "assign_to", select: "name email role", strictPopulate: false },
      { path: "assign_by", select: "name email role", strictPopulate: false },
    ]);

    return createSuccessResponse({
      message: "FCR ticket updated successfully",
      ticket: ticket.toJSON(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/admin/fcr/[id]
 * Delete an FCR ticket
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
    if (!(await canDeleteFCR())) {
      throw new AuthorizationError("You don't have permission to delete FCR tickets");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { ticket: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot delete FCR tickets at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid FCR ticket ID format");
    }

    await connectToDatabase();

    const ticket = await SupportModel.findOne({
      _id: id,
      ticket_type: "fcr",
    });

    if (!ticket) {
      throw new NotFoundError("FCR ticket not found");
    }

    // Store ticket info before deletion
    const ticketNumber = ticket.ticket_number;
    const customerNumber = ticket.customer_number;
    const ticketStatus = ticket.status;

    // Delete the ticket
    await SupportModel.deleteOne({ _id: id });

    // Update customer stats
    const customer = await CustomerModel.findOne({ phone: customerNumber });

    if (customer && customer.complaint_stats) {
      customer.complaint_stats.total_complaints = Math.max(
        0,
        customer.complaint_stats.total_complaints - 1
      );

      // Use string comparison to avoid type narrowing issues
      const statusStr = String(ticketStatus);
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

    // Log activity
    const userAgent = _request.headers.get("user-agent") || "unknown";
    const parser = new UAParser(userAgent);
    const deviceResult = parser.getDevice();
    const device_info = {
      type: deviceResult.type || "unknown",
      brand: deviceResult.vendor || undefined,
      model: deviceResult.model || undefined,
    };

    const ip_address =
      _request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "delete",
      entity_type: "fcr-ticket",
      entity_id: id,
      description: `${session.user.name} deleted FCR ticket ${ticketNumber}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      status: "success",
      metadata: {
        ticket_number: ticketNumber,
        ticket_type: "fcr",
      },
    });

    revalidatePath("/admin/fcr");

    return createSuccessResponse({
      message: "FCR ticket deleted successfully",
      ticket_number: ticketNumber,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
