/**
 * ═══════════════════════════════════════════════════════════════
 * ESCALATION LEVELS API
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/complaints/escalation-levels?team_id={id}
 * Returns the escalation levels for a team's escalation chain
 */

import type { NextRequest } from "next/server";
import { handleApiError, createSuccessResponse } from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { EscalationChainModel } from "@/features/admin/support/complaint/escalationChain/schema/escalationChain.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const searchParams = new URL(request.url).searchParams;
    const teamId = searchParams.get("team_id");

    if (!teamId) {
      return createSuccessResponse({
        levels: [],
        message: "Team ID is required",
      });
    }

    await connectToDatabase();

    // Find active escalation chain for the team
    const chain = await EscalationChainModel.findOne({
      team: teamId,
      is_active: true,
    })
      .populate("levels.assigned_to", "name email role")
      .lean();

    if (!chain) {
      return createSuccessResponse({
        levels: [],
        message: "No active escalation chain configured for this team",
      });
    }

    // Return the levels
    const levels = (chain as any).levels.map((level: any) => ({
      level: level.level,
      name: level.name,
      assigned_to: level.assigned_to,
      email: level.email,
      auto_notify_hours: level.auto_notify_hours,
      sla_response_hours: level.sla_response_hours,
    }));

    const chainData = chain as any;
    return createSuccessResponse({
      levels,
      chain_name: chainData.name,
      chain_id: chainData._id,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
