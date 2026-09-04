/**
 * ═══════════════════════════════════════════════════════════════
 * AGENT PERFORMANCE DASHBOARD API
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/complaints/performance/agents
 * - Get performance metrics for all agents in a team
 *
 * GET /api/admin/complaints/performance/agents?agent_id=
 * - Get performance for a specific agent
 *
 * GET /api/admin/complaints/performance/agents?team_id=
 * - Get performance for all agents in a specific team
 *
 * GET /api/admin/complaints/performance/agents?period=last_30_days
 * - Get agent performance for specific time period
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  getAgentPerformance,
  getTeamAgentsPerformance,
} from "@/features/admin/support/complaint/services/dashboardService";

// ═══════════════════════════════════════════════════════════════
// GET - Get Agent Performance Metrics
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
    const agentId = searchParams.get("agent_id");
    const teamId = searchParams.get("team_id");
    const period = (searchParams.get("period") as any) || "last_30_days";
    const customStart = searchParams.get("start_date")
      ? new Date(searchParams.get("start_date")!)
      : undefined;
    const customEnd = searchParams.get("end_date")
      ? new Date(searchParams.get("end_date")!)
      : undefined;

    // Validate period
    const validPeriods = ["last_7_days", "last_30_days", "this_month", "last_month", "custom"];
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

    if (agentId) {
      // Get single agent performance
      data = await getAgentPerformance(agentId, period, customStart, customEnd);

      if (!data) {
        return NextResponse.json(
          {
            success: false,
            message: "Agent not found or no data for the specified period",
          },
          { status: 404 }
        );
      }
    } else if (teamId) {
      // Get all agents performance for a team
      data = await getTeamAgentsPerformance(teamId, period, customStart, customEnd);

      if (!data || data.length === 0) {
        return NextResponse.json(
          {
            success: false,
            message: "Team not found or has no agents",
          },
          { status: 404 }
        );
      }
    } else {
      return NextResponse.json(
        {
          success: false,
          message: "Either agent_id or team_id must be specified",
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      data: data,
      count: Array.isArray(data) ? data.length : 1,
    });
  } catch (error) {
    console.error("Error getting agent performance:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to get agent performance metrics",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
