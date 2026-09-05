import { NextRequest, NextResponse } from "next/server";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getNotificationViewer } from "@/features/admin/notifications/server/notification-auth";
import { listNotifications } from "@/features/admin/notifications/server/notification-service";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const viewer = await getNotificationViewer();
    if (!viewer) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    const requestedLimit = Number(
      request.nextUrl.searchParams.get("limit") || 20,
    );
    const limit = Math.min(Math.max(requestedLimit || 20, 1), 50);
    return createSuccessResponse(await listNotifications(viewer, limit));
  } catch (error) {
    return handleApiError(error);
  }
}
