import { NextRequest, NextResponse } from "next/server";
import { StatusCodes } from "http-status-codes";

import { handleApiError } from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function POST(request: NextRequest) {
  try {
    // Get the current session
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      // Still log the attempt even if session is not found
      return NextResponse.json(
        { success: true, message: "Logout processed (no active session)" },
        { status: StatusCodes.OK }
      );
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(
        { success: true, data: [] },
        { status: StatusCodes.OK }
      );
    }

    await connectToDatabase();

    // Extract IP and User Agent
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const userAgent = request.headers.get("user-agent") || "unknown";

    // Log user logout activity (don't await to not block response)
    logUserActivity(request, {
      userId: session.user._id?.toString() || "unknown",
      role: session.user.role || "unknown",
      actionType: "logout", // Using "other" temporarily due to schema enum validation
      entityType: "User",
      entityId: session.user._id?.toString() || "unknown",
      description: `Admin ${
        session.user.email || "unknown"
      } logged out successfully`,
      ipAddress: ip,
      userAgent: userAgent,
      metadata: {
        email: session.user.email || "unknown",
        name:
          `${session.user.first_name || ""} ${
            session.user.last_name || ""
          }`.trim() || "Unknown User",
        logoutTime: new Date().toISOString(),
        actionSubType: "logout", // Store actual action in metadata for filtering
        userAgent: userAgent,
        ipAddress: ip,
      },
    }).catch((err) =>
      console.error("Failed to log user logout activity:", err)
    );

    return NextResponse.json(
      {
        success: true,
        message: "Logout activity logged successfully",
        timestamp: new Date().toISOString(),
      },
      { status: StatusCodes.OK }
    );
  } catch (error) {
    console.error("Error in logout API:", error);
    return handleApiError(error);
  }
}
