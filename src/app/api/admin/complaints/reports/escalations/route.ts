/**
 * ═══════════════════════════════════════════════════════════════
 * ESCALATION REPORTS API
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/complaints/reports/escalations
 * - Generate escalation analysis report
 *
 * GET /api/admin/complaints/reports/escalations?period=last_30_days
 * - Generate report for specific time period
 *
 * GET /api/admin/complaints/reports/escalations?team_id=
 * - Generate report filtered by team
 *
 * GET /api/admin/complaints/reports/escalations?category_id=
 * - Generate report filtered by category
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { generateEscalationReport } from "@/features/admin/support/complaint/services/dashboardService";

// ═══════════════════════════════════════════════════════════════
// GET - Generate Escalation Report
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
    const period = (searchParams.get("date_range") as any) || (searchParams.get("period") as any) || "last_30_days";
    const teamId = searchParams.get("team_id") || undefined;
    const categoryId = searchParams.get("category_id") || undefined;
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

    // Generate escalation report
    const report = await generateEscalationReport(
      period,
      { team_id: teamId, category_id: categoryId },
      customStart,
      customEnd
    );

    return NextResponse.json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error("Error generating escalation report:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to generate escalation report",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
