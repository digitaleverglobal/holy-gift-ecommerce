import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { IVRCallModel } from "@/features/admin/ivr/schema/ivrCall.schema";
import { connectToDatabase } from "@/database/db";
import type { IVRStats } from "@/features/admin/ivr/types/ivr.types";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

/**
 * GET /api/admin/ivr/stats
 * Get IVR statistics
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json({
        success: true,
        data: {
          total_calls: 0,
          answered: 0,
          no_answer: 0,
          failed: 0,
          confirmed: 0,
          cancelled: 0,
          pending_processing: 0,
        },
      });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const from_date = searchParams.get("from_date");
    const to_date = searchParams.get("to_date");

    // Default to last 30 days
    const today = new Date();
    const thirtyDaysAgo = new Date(today);
    thirtyDaysAgo.setDate(today.getDate() - 30);

    const fromDate = from_date
      ? new Date(from_date as string)
      : thirtyDaysAgo;
    const toDate = to_date
      ? new Date(to_date as string + "T23:59:59")
      : today;

    // Get all calls in date range
    const calls = await IVRCallModel.find({
      created_at: {
        $gte: fromDate,
        $lte: toDate,
      },
    }).lean();

    const stats: IVRStats = {
      total_calls: calls.length,
      answered: 0,
      no_answer: 0,
      failed: 0,
      confirmed: 0,
      cancelled: 0,
      pending_processing: 0,
    };

    for (const call of calls as any[]) {
      // Count by call status
      switch (call.call_status) {
        case "answered":
          stats.answered++;
          break;
        case "no_answer":
          stats.no_answer++;
          break;
        case "failed":
        case "busy":
          stats.failed++;
          break;
      }

      // Count confirmed/cancelled
      if (call.digit_pressed === "1") {
        stats.confirmed++;
      } else if (call.digit_pressed === "0") {
        stats.cancelled++;
      }

      // Count pending processing
      if (
        !call.processed &&
        call.digit_pressed &&
        call.digit_pressed !== ""
      ) {
        stats.pending_processing++;
      }
    }

    return NextResponse.json({
      success: true,
      data: stats,
    });
  } catch (error: any) {
    console.error("Error fetching IVR stats:", error);

    return NextResponse.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to fetch IVR statistics",
        },
      },
      { status: error instanceof AuthorizationError ? 403 : 500 }
    );
  }
}
