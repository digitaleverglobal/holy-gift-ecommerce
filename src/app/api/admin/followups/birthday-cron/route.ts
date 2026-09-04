/**
 * ═══════════════════════════════════════════════════════════════
 * BIRTHDAY FOLLOW-UP CRON JOB API
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/followups/birthday-cron
 * - Get current birthday cron job status
 * - Returns summary of upcoming birthdays and job statistics
 *
 * POST /api/admin/followups/birthday-cron
 * - Manually trigger the birthday cron job
 * - Supports dry-run mode for testing
 * - Returns detailed job execution results
 *
 * Usage with External Cron Services:
 * - Configure cron job to call POST endpoint daily (e.g., at 9:00 AM)
 * - Example: curl -X POST https://your-domain.com/api/admin/followups/birthday-cron
 *
 * Cron Job Schedule Recommendations:
 * - Daily at 9:00 AM: 0 9 * * *
 * - Every 6 hours: 0 *&#47;6 * * *
 * - Every hour: 0 * * * *
 */

import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  manualBirthdayCronTrigger,
  getBirthdayCronJobSummary,
} from "@/features/admin/followups/server/birthdayCronJobService";

// ═══════════════════════════════════════════════════════════════
// AUTHENTICATION MIDDLEWARE
// ═══════════════════════════════════════════════════════════════

/**
 * Verify authentication for cron job requests
 * For external cron services, supports API key authentication
 * For manual triggers, requires user authentication
 */
async function authenticateRequest(
  request: NextRequest,
  allowApiKey: boolean = true
): Promise<{ success: boolean; user?: any; error?: string }> {
  // Try API key authentication first (for external cron services)
  if (allowApiKey) {
    const apiKey = request.headers.get("x-cron-api-key");
    const validApiKey = process.env.CRON_API_KEY;

    if (apiKey && validApiKey && apiKey === validApiKey) {
      return { success: true, user: { isCron: true } };
    }
  }

  // Fall back to session authentication (for manual triggers)
  try {
    const session = await getServerAuthSession();
    if (session && session.user) {
      const currentUser = session.user as any;
      // Only allow admins and superadmins
      if (["admin", "superadmin", "masteradmin"].includes(currentUser.role)) {
        return { success: true, user: currentUser };
      }
    }
  } catch (error) {
    // Session auth failed
  }

  return { success: false, error: "Unauthorized: Invalid credentials" };
}

// ═══════════════════════════════════════════════════════════════
// GET - Get Birthday Cron Job Status
// ═══════════════════════════════════════════════════════════════

export async function GET(request: NextRequest) {
  try {
    // Verify authentication (require session for GET)
    const auth = await authenticateRequest(request, false);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: auth.error },
        { status: 401 }
      );
    }

    // Get summary or full report based on query parameter
    const searchParams = request.nextUrl.searchParams;
    const summaryOnly = searchParams.get("summary") === "true";

    if (summaryOnly) {
      // Return just the summary
      const summary = await getBirthdayCronJobSummary();
      return NextResponse.json({
        success: true,
        data: summary,
      });
    }

    // Return full status (can be extended to include job history)
    const summary = await getBirthdayCronJobSummary();

    return NextResponse.json({
      success: true,
      data: {
        ...summary,
        cron_info: {
          recommended_schedule: "0 9 * * * (Daily at 9:00 AM)",
          description: "Checks for upcoming birthdays and creates follow-ups",
          endpoint: "/api/admin/followups/birthday-cron",
        },
      },
    });
  } catch (error) {
    console.error("Error getting birthday cron job status:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to get birthday cron job status",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// ═══════════════════════════════════════════════════════════════
// POST - Trigger Birthday Cron Job
// ═══════════════════════════════════════════════════════════════

export async function POST(request: NextRequest) {
  try {
    // Verify authentication (allow API key for external cron services)
    const auth = await authenticateRequest(request, true);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: auth.error },
        { status: 401 }
      );
    }

    // Parse request body for options
    const body = await request.json().catch(() => ({}));

    const options = {
      daysAhead: body.daysAhead ?? 3,
      createFollowUps: body.createFollowUps ?? true,
      sendNotifications: body.sendNotifications ?? true,
      sendAdminAlert: body.sendAdminAlert ?? true,
      dryRun: body.dryRun === true,
    };

    // Trigger the cron job
    const { success, result } = await manualBirthdayCronTrigger(options);

    return NextResponse.json({
      success,
      message: success
        ? options.dryRun
          ? "Birthday cron job dry-run completed successfully"
          : "Birthday cron job completed successfully"
        : "Birthday cron job failed",
      data: result,
    });
  } catch (error) {
    console.error("Error triggering birthday cron job:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to trigger birthday cron job",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// ═══════════════════════════════════════════════════════════════
// OPTIONS - CORS Preflight
// ═══════════════════════════════════════════════════════════════

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, x-cron-api-key",
      "Access-Control-Max-Age": "86400",
    },
  });
}
