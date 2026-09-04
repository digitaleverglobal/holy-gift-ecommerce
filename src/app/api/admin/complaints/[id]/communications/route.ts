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
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";

// ═══════════════════════════════════════════════════════════════
// GET COMMUNICATIONS API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/admin/complaints/[id]/communications
 * Get all communications for a complaint
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        {
          message: "System is in safe mode. Cannot fetch communications at this time.",
          communications: [],
        },
        StatusCodes.SERVICE_UNAVAILABLE
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid complaint ID format");
    }

    const searchParams = new URL(request.url).searchParams;
    const includeInternal = searchParams.get("include_internal") === "true";

    await connectToDatabase();

    // Find the complaint
    const complaint = await SupportModel.findOne({
      _id: id,
      ticket_type: "complaint",
    }).populate({
      path: "communications.sent_by",
      select: "name email role",
      strictPopulate: false,
    });

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    // Filter communications based on include_internal flag
    let communications = complaint.communications || [];
    if (!includeInternal) {
      communications = communications.filter((c: any) => !c.is_internal);
    }

    // Sort by creation date (oldest first for conversation view)
    communications = communications.sort((a: any, b: any) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );

    return createSuccessResponse({
      complaint_id: id,
      ticket_number: complaint.ticket_number,
      communications: communications,
      total_count: communications.length,
      internal_count: (complaint.communications || []).filter((c: any) => c.is_internal).length,
      external_count: (complaint.communications || []).filter((c: any) => !c.is_internal).length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
