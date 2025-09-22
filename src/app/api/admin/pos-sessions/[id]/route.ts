import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { POSSessionModel } from "@/features/admin/pos/schema/posSchema";
import { UserModel } from "@/features/auth/schema/user.schema";
import { z } from "zod";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";

interface RouteParams {
  params: Promise<{ id: string }>;
}

const closePOSSessionSchema = z.object({
  closing_cash: z.number().min(0, "Closing cash must be at least 0"),
  notes: z.string().optional(),
});

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const { closing_cash, notes } = await validateRequestBody(
      request,
      closePOSSessionSchema
    );

    // Connect to database
    await connectToDatabase();

    const { id } = await params;

    // Find and close the POS session
    const posSession = await POSSessionModel.findOneAndUpdate(
      {
        _id: id,
        opened_by: session.user._id,
        status: "open",
      },
      {
        closing_cash,
        notes,
        closed_by: session.user._id,
        end_time: new Date(),
        status: "closed",
      },
      { new: true }
    ).populate(["opened_by", "closed_by"], "name email");

    if (!posSession) {
      throw new NotFoundError("Active POS session not found");
    }

    // Calculate expected closing cash (you might want to implement this based on sales)
    const expectedClosingCash = posSession.opening_cash; // TODO: Add sales calculations
    posSession.expected_closing_cash = expectedClosingCash;
    await posSession.save();

    // Log user activity
    await logUserActivity(request, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "update",
      entityType: "pos-session",
      entityId: posSession._id.toString(),
      description: `Closed POS session with closing cash: ${closing_cash}`,
      ipAddress:
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        "unknown",
      userAgent: request.headers.get("user-agent") || "unknown",
      metadata: {
        opening_cash: posSession.opening_cash,
        closing_cash,
        expected_closing_cash: expectedClosingCash,
        session_duration:
          new Date().getTime() - posSession.start_time.getTime(),
        notes,
      },
    }).catch(console.error);

    return createSuccessResponse(posSession.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
