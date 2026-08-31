/**
 * ═══════════════════════════════════════════════════════════════
 * FCR PERFORMANCE METRICS API ENDPOINT
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/fcr/performance - Get FCR performance metrics
 */

import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { StatusCodes } from "http-status-codes";
import { getFCRPerformanceMetrics } from "@/features/admin/support/complaint/services/fcrService";

/**
 * GET /api/admin/fcr/performance
 * Get FCR performance metrics for an agent or team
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

    // Get FCR performance metrics
    const performance = await getFCRPerformanceMetrics(
      agentId,
      teamId,
      period
    );

    if (!performance) {
      throw new NotFoundError("No FCR data found for the specified criteria");
    }

    return createSuccessResponse({
      performance,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
