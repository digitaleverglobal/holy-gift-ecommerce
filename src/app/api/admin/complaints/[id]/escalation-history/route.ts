/**
 * ═══════════════════════════════════════════════════════════════
 * ESCALATION HISTORY API
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/complaints/[id]/escalation-history
 * Returns the escalation history for a specific complaint
 */

import type { NextRequest } from "next/server";
import { handleApiError, createSuccessResponse } from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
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
      .populate("escalation_history.escalated_by", "name email role")
      .populate("escalation_history.escalated_to", "name email role")
      .lean();

    if (!complaint) {
      throw new NotFoundError("Complaint not found");
    }

    const escalationHistory = (complaint as any).escalation_history || [];

    return createSuccessResponse({
      ticket_number: complaint.ticket_number,
      current_level: complaint.escalation_level || 0,
      escalations: escalationHistory.map((h: any) => ({
        escalated_at: h.escalated_at,
        from_level: h.from_level,
        to_level: h.to_level,
        escalated_by: h.escalated_by?._id?.toString() || h.escalated_by?.toString(),
        escalated_by_name: h.escalated_by?.name || "Unknown",
        escalated_to: h.escalated_to?._id?.toString() || h.escalated_to?.toString(),
        escalated_to_name: h.escalated_to_name || h.escalated_to?.name || "Unknown",
        reason: h.reason,
        notified: h.notified,
        sla_hours_remaining: h.sla_hours_remaining,
      })),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
