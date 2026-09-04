/**
 * ═══════════════════════════════════════════════════════════════
 * FCR TO COMPLAINT CONVERSION API ENDPOINT
 * ═══════════════════════════════════════════════════════════════
 *
 * POST /api/admin/complaints/:id/convert-to-complaint
 *
 * Convert an FCR ticket to a Complaint when it requires investigation
 */

import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { StatusCodes } from "http-status-codes";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import { convertToComplaint } from "@/features/admin/support/complaint/services/fcrService";

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const { id } = params;
    const body = await request.json();

    // Validate required fields
    if (!body.reason) {
      throw new BadRequestError("Conversion reason is required");
    }

    await connectToDatabase();

    // Verify ticket exists and is FCR type
    const ticket = await SupportModel.findById(id);
    if (!ticket) {
      throw new NotFoundError("Ticket not found");
    }

    if ((ticket as any).ticket_type !== "fcr") {
      throw new BadRequestError("Only FCR tickets can be converted to complaints");
    }

    // Convert FCR to Complaint
    const result = await convertToComplaint({
      ticket_id: id,
      converted_by: session.user._id.toString(),
      reason: body.reason,
      team_id: body.team_id,
      sla_priority: body.sla_priority,
    });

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

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "update",
      entity_type: "fcr-ticket",
      entity_id: id,
      description: `${session.user.name} converted FCR ticket ${(ticket as any).ticket_number} to Complaint`,
      ip_address,
      user_agent: userAgent,
      device_info,
      status: "success",
      metadata: {
        ticket_number: (ticket as any).ticket_number,
        conversion_reason: body.reason,
        assigned_team: result.assigned_team,
      },
    });

    revalidatePath("/admin/fcr");
    revalidatePath("/admin/complaints");
    revalidatePath("/admin/support");

    return createSuccessResponse(
      {
        message: "FCR ticket converted to complaint successfully",
        ticket: result.ticket,
        assigned_team: result.assigned_team,
      },
      StatusCodes.OK
    );
  } catch (error) {
    return handleApiError(error);
  }
}
