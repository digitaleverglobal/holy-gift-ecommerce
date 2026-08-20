/**
 * ═══════════════════════════════════════════════════════════════
 * COMPLAINT SLA MONITORING API
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/complaints/sla/monitoring
 * - Get current SLA monitoring status for all open complaints
 * - Returns summary and detailed breakdown by status
 *
 * POST /api/admin/complaints/sla/monitoring
 * - Manually trigger the SLA monitoring job
 * - Processes warnings and escalations
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  getAllSLAMonitoring,
} from "@/features/admin/support/complaint/services/slaService";
import {
  manualMonitoringTrigger,
} from "@/features/admin/support/complaint/services/slaMonitoringJob";

// ═══════════════════════════════════════════════════════════════
// GET - Get SLA Monitoring Status
// ═══════════════════════════════════════════════════════════════

export async function GET(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Parse query parameters for filtering
    const searchParams = request.nextUrl.searchParams;
    const filters = {
      team_id: searchParams.get("team_id") || undefined,
      agent_id: searchParams.get("agent_id") || undefined,
      priority: searchParams.get("priority") || undefined,
      status: searchParams.get("status") || undefined,
    };

    // Get summary or full report based on query parameter
    const summaryOnly = searchParams.get("summary") === "true";

    const report = await getAllSLAMonitoring(filters);

    if (summaryOnly) {
      // Return just the summary
      return NextResponse.json({
        success: true,
        data: {
          timestamp: report.timestamp,
          total_complaints: report.total_complaints,
          on_track: report.on_track,
          first_warning: report.first_warning,
          second_warning: report.second_warning,
          critical_warning: report.critical_warning,
          breached: report.breached,
          no_sla: report.no_sla,
          needs_attention:
            report.first_warning +
            report.second_warning +
            report.critical_warning +
            report.breached,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: report,
    });
  } catch (error) {
    console.error("Error getting SLA monitoring status:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to get SLA monitoring status",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// ═══════════════════════════════════════════════════════════════
// POST - Manually Trigger Monitoring Job
// ═══════════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Trigger the monitoring job
    const { success, result } = await manualMonitoringTrigger();

    return NextResponse.json({
      success,
      message: success
        ? "SLA monitoring job completed successfully"
        : "SLA monitoring job failed",
      data: result,
    });
  } catch (error) {
    console.error("Error triggering SLA monitoring job:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to trigger SLA monitoring job",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
