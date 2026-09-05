import { NextResponse } from "next/server";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getNotificationViewer } from "@/features/admin/notifications/server/notification-auth";
import { markAllNotificationsRead } from "@/features/admin/notifications/server/notification-service";

export async function POST() {
  try {
    const viewer = await getNotificationViewer();
    if (!viewer) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }
    const markedCount = await markAllNotificationsRead(viewer);
    return createSuccessResponse({ markedCount });
  } catch (error) {
    return handleApiError(error);
  }
}
