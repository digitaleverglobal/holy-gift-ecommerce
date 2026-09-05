import { NextResponse } from "next/server";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getNotificationViewer } from "@/features/admin/notifications/server/notification-auth";
import { markNotificationRead } from "@/features/admin/notifications/server/notification-service";

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const viewer = await getNotificationViewer();
    if (!viewer) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    const { id } = await params;
    const marked = await markNotificationRead(viewer, id);
    if (!marked) {
      return NextResponse.json(
        { success: false, message: "Notification not found" },
        { status: 404 },
      );
    }
    return createSuccessResponse({ marked: true });
  } catch (error) {
    return handleApiError(error);
  }
}
