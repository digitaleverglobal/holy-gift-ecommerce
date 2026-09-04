/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT DASHBOARD OVERVIEW API
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/complaints/dashboard
 * - Get main complaint system dashboard overview
 * - Returns summary metrics, trends, and breakdowns
 *
 * GET /api/admin/complaints/dashboard?period=last_7_days
 * - Get dashboard for specific time period
 * - Options: today, yesterday, last_7_days, last_30_days, this_month, last_month, this_year
 *
 * GET /api/admin/complaints/dashboard?team_id=
 * - Get dashboard filtered by team
 *
 * GET /api/admin/complaints/dashboard?agent_id=
 * - Get dashboard filtered by agent
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getDashboardOverview } from "@/features/admin/support/complaint/services/dashboardService";
import { requireViewDashboard } from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";

// ═══════════════════════════════════════════════════════════════
// GET - Get Dashboard Overview
// ═══════════════════════════════════════════════════════════════

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireViewDashboard();

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const period = (searchParams.get("date_range") as any) || (searchParams.get("period") as any) || "last_30_days";
    const teamId = searchParams.get("team_id") || undefined;
    const agentId = searchParams.get("agent_id") || undefined;
    const categoryId = searchParams.get("category_id") || undefined;
    const customStart = searchParams.get("start_date")
      ? new Date(searchParams.get("start_date")!)
      : undefined;
    const customEnd = searchParams.get("end_date")
      ? new Date(searchParams.get("end_date")!)
      : undefined;

    // Validate period
    const validPeriods = ["today", "yesterday", "last_7_days", "last_30_days", "this_month", "last_month", "this_year", "custom"];
    if (!validPeriods.includes(period)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid period. Must be one of: " + validPeriods.join(", "),
        },
        { status: 400 }
      );
    }

    // Get dashboard overview
    const dashboard = await getDashboardOverview(
      period,
      { team_id: teamId, agent_id: agentId, category_id: categoryId },
      customStart,
      customEnd
    );

    return NextResponse.json({
      success: true,
      data: dashboard,
    });
  } catch (error) {
    console.error("Error getting dashboard overview:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to get dashboard overview",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
