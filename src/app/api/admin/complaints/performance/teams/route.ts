/**
 * ═══════════════════════════════════════════════════════════════
 * TEAM PERFORMANCE DASHBOARD API
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/complaints/performance/teams
 * - Get performance metrics for all teams
 *
 * GET /api/admin/complaints/performance/teams?period=last_30_days
 * - Get team performance for specific time period
 *
 * GET /api/admin/complaints/performance/teams?team_id=
 * - Get performance for a specific team only
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  getAllTeamsPerformance,
  getTeamPerformance,
} from "@/features/admin/support/complaint/services/dashboardService";

// ═══════════════════════════════════════════════════════════════
// GET - Get Team Performance Metrics
// ═══════════════════════════════════════════════════════════════

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const teamId = searchParams.get("team_id");
    const period = (searchParams.get("date_range") as any) || (searchParams.get("period") as any) || "last_30_days";
    const customStart = searchParams.get("start_date")
      ? new Date(searchParams.get("start_date")!)
      : undefined;
    const customEnd = searchParams.get("end_date")
      ? new Date(searchParams.get("end_date")!)
      : undefined;

    // Validate period
    const validPeriods = ["today", "yesterday", "last_7_days", "last_30_days", "this_month", "last_month", "custom"];
    if (!validPeriods.includes(period)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid period. Must be one of: " + validPeriods.join(", "),
        },
        { status: 400 }
      );
    }

    let data;

    if (teamId) {
      // Get single team performance
      data = await getTeamPerformance(teamId, period, customStart, customEnd);

      if (!data) {
        return NextResponse.json(
          {
            success: false,
            message: "Team not found or no data for the specified period",
          },
          { status: 404 }
        );
      }
    } else {
      // Get all teams performance
      data = await getAllTeamsPerformance(period, customStart, customEnd);
    }

    return NextResponse.json({
      success: true,
      data: data,
      count: Array.isArray(data) ? data.length : 1,
    });
  } catch (error) {
    console.error("Error getting team performance:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to get team performance metrics",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
