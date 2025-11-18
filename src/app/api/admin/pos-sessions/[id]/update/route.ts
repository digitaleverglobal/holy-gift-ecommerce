import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { POSSessionModel } from "@/features/admin/pos/schema/posSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    const { id } = await params;

    // Get request body
    const body = await request.json();
    const { opening_cash, closing_cash, notes } = body;

    // Find and update session
    const posSession = await POSSessionModel.findById(id);
    if (!posSession) {
      throw new NotFoundError("POS session not found");
    }

    const updateData: any = {};

    // Update fields
    if (opening_cash !== undefined) {
      posSession.opening_cash = opening_cash;
      updateData.opening_cash = opening_cash;
    }
    if (closing_cash !== undefined) {
      posSession.closing_cash = closing_cash;
      updateData.closing_cash = closing_cash;
    }
    if (notes !== undefined) {
      posSession.notes = notes;
      updateData.notes = notes;
    }

    await posSession.save();

    // Fetch updated session with populated fields
    const updatedSession = await POSSessionModel.findById(id)
      .populate({ path: "opened_by", model: AdminModel, select: "name email" })
      .populate({ path: "closed_by", model: AdminModel, select: "name email" })
      .lean();

    // Log user activity
    await logUserActivity(request, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "update",
      entityType: "pos-session",
      entityId: posSession._id.toString(),
      description: `Updated POS session details`,
      ipAddress:
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        "unknown",
      userAgent: request.headers.get("user-agent") || "unknown",
      metadata: updateData,
    }).catch(console.error);

    return createSuccessResponse(updatedSession);
  } catch (error) {
    return handleApiError(error);
  }
}
