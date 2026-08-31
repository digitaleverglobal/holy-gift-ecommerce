/**
 * ═══════════════════════════════════════════════════════════════
 * FCR QUICK RESOLVE API ENDPOINT
 * ═══════════════════════════════════════════════════════════════
 *
 * POST /api/admin/complaints/:id/fcr-resolve
 *
 * Quick-resolve an FCR ticket (First Call Resolution)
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
import { quickResolveFCR } from "@/features/admin/support/complaint/services/fcrService";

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
    if (!body.resolution_notes) {
      throw new BadRequestError("Resolution notes are required");
    }

    await connectToDatabase();

    // Verify ticket exists and is FCR type
    const ticket = await SupportModel.findById(id);
    if (!ticket) {
      throw new NotFoundError("Ticket not found");
    }

    if ((ticket as any).ticket_type !== "fcr") {
      throw new BadRequestError("Only FCR tickets can be quick-resolved");
    }

    if (!["pending", "inprogress"].includes((ticket as any).status)) {
      throw new BadRequestError("Ticket is not in a resolvable state");
    }

    // Quick resolve the FCR ticket
    const result = await quickResolveFCR({
      ticket_id: id,
      resolved_by: session.user._id.toString(),
      resolution_notes: body.resolution_notes,
      customer_satisfied: body.customer_satisfied,
      customer_feedback: body.customer_feedback,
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
      description: `${session.user.name} quick-resolved FCR ticket ${(ticket as any).ticket_number}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      status: "success",
      metadata: {
        ticket_number: (ticket as any).ticket_number,
        resolution_time_minutes: result.resolution_time_minutes,
        customer_satisfied: body.customer_satisfied,
      },
    });

    revalidatePath("/admin/fcr");
    revalidatePath("/admin/support");

    return createSuccessResponse(
      {
        message: "FCR ticket resolved successfully",
        ticket: result.ticket,
        resolution_time_minutes: result.resolution_time_minutes,
      },
      StatusCodes.OK
    );
  } catch (error) {
    return handleApiError(error);
  }
}
