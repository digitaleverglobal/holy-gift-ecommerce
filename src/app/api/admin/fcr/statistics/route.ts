/**
 * ═══════════════════════════════════════════════════════════════
 * FCR STATISTICS API ENDPOINT
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/fcr/statistics - Get FCR statistics and metrics
 */

import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { StatusCodes } from "http-status-codes";
import { getFCRStatistics } from "@/features/admin/support/complaint/services/fcrService";

/**
 * GET /api/admin/fcr/statistics
 * Get comprehensive FCR statistics
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();

    const searchParams = new URL(request.url).searchParams;

    // Get query parameters
    const period = (searchParams.get("period") as any) || "last_30_days";
    const agentId = searchParams.get("agent_id") || undefined;
    const teamId = searchParams.get("team_id") || undefined;
    const categoryId = searchParams.get("category_id") || undefined;

    // Get FCR statistics
    const statistics = await getFCRStatistics(
      period,
      {
        agent_id: agentId,
        team_id: teamId,
        category_id: categoryId,
      }
    );

    return createSuccessResponse({
      statistics,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
