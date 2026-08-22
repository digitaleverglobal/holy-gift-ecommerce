import { connectToDatabase } from "@/database/db";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import {
  AuthenticationError,
  NotFoundError,
  AuthorizationError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { NextRequest, NextResponse } from "next/server";
import {
  checkAndCreateBirthdayFollowUps,
  getTodaysBirthdays,
  getBirthdayFollowUpStats,
  sendBirthdayNotifications,
  getUpcomingBirthdays,
} from "@/features/admin/followups/server/birthdayFollowupService";

/**
 * POST - Trigger birthday follow-up check and creation
 * This endpoint is designed to be called by a scheduled job (cron)
 * or manually by admin
 */
export async function POST(request: NextRequest) {
  try {
    // Get current user session
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      throw new AuthenticationError("Unauthorized");
    }

    const currentUser = token.user as any;

    // Only allow superadmin and admin to trigger this
    if (
      !["superadmin", "admin"].includes(currentUser.role) &&
      !request.headers.get("x-cron-job") // Allow cron jobs without auth
    ) {
      throw new AuthorizationError(
        "Only administrators can trigger birthday follow-up checks"
      );
    }

    await connectToDatabase();

    // Parse request body for options
    const body = await request.json().catch(() => ({}));
    const daysAhead = body.daysAhead ?? 3;
    const createFollowUps = body.createFollowUps ?? true;
    const assignToAllEmployees = body.assignToAllEmployees ?? false;
    const dryRun = body.dryRun ?? false;

    // Run the birthday check
    const result = await checkAndCreateBirthdayFollowUps({
      daysAhead,
      createFollowUps: !dryRun && createFollowUps,
      assignToAllEmployees,
    });

    // Send notifications if follow-ups were created
    if (result.success && result.created > 0 && !dryRun) {
      await sendBirthdayNotifications(result.upcomingBirthdays);
    }

    return createSuccessResponse(
      {
        ...result,
        timestamp: new Date().toISOString(),
        triggeredBy: currentUser.role === "system" ? "cron" : currentUser._id,
      },
      200,
      "Birthday follow-up check completed"
    );
  } catch (error) {
    console.error("Error in birthday check endpoint:", error);
    return handleApiError(error);
  }
}

/**
 * GET - Get upcoming birthdays information (read-only)
 * Does not create any follow-ups, just returns the data
 */
export async function GET(request: NextRequest) {
  try {
    // Get current user session
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      throw new AuthenticationError("Unauthorized");
    }

    const currentUser = token.user as any;

    // Only allow admins and employees to view
    if (!["superadmin", "admin", "employee"].includes(currentUser.role)) {
      throw new AuthorizationError(
        "Only authorized staff can view birthday information"
      );
    }

    await connectToDatabase();

    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const daysAhead = parseInt(searchParams.get("daysAhead") || "3", 10);
    const includeStats = searchParams.get("includeStats") === "true";

    // Get upcoming birthdays
    const upcomingBirthdays = await getUpcomingBirthdays(daysAhead);

    // Optionally get today's birthdays
    const todaysBirthdays = await getTodaysBirthdays();

    const response: any = {
      upcomingBirthdays,
      todaysBirthdays,
      count: upcomingBirthdays.length,
      todaysCount: todaysBirthdays.length,
      daysAhead,
      retrievedAt: new Date().toISOString(),
    };

    // Optionally include statistics
    if (includeStats) {
      response.stats = await getBirthdayFollowUpStats();
    }

    return createSuccessResponse(
      response,
      200,
      "Birthday information retrieved successfully"
    );
  } catch (error) {
    console.error("Error getting birthday information:", error);
    return handleApiError(error);
  }
}
