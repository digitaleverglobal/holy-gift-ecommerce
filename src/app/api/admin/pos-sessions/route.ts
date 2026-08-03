import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { POSSessionModel } from "@/features/admin/pos/schema/posSchema";
import { UserModel } from "@/features/auth/schema/user.schema";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

const createPOSSessionSchema = z.object({
  opening_cash: z.number().min(0, "Opening cash must be at least 0"),
  notes: z.string().optional(),
});

const closePOSSessionSchema = z.object({
  closing_cash: z.number().min(0, "Closing cash must be at least 0"),
  notes: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return no active session if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({
        activeSession: null,
        hasActiveSession: false,
      });
    }

    // Connect to database
    await connectToDatabase();

    // Ensure User model is registered
    UserModel;

    // Get current active POS session for the user
    const activePOSSession = await POSSessionModel.findOne({
      opened_by: session.user._id,
      status: "open",
    })
      .populate("opened_by", "name email")
      .populate("closed_by", "name email")
      .lean();

    return createSuccessResponse({
      activeSession: activePOSSession,
      hasActiveSession: !!activePOSSession,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const { opening_cash, notes } = await validateRequestBody(
      request,
      createPOSSessionSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if user already has an active POS session
    const existingSession = await POSSessionModel.findOne({
      opened_by: session.user._id,
      status: "open",
    });

    if (existingSession) {
      throw new BadRequestError("You already have an active POS session");
    }

    // Create new POS session
    const posSession = await POSSessionModel.create({
      opened_by: session.user._id,
      opening_cash,
      notes,
      start_time: new Date(),
      status: "open",
    });

    // Populate the created session
    const populatedSession = await POSSessionModel.findById(posSession._id)
      .populate({ path: "opened_by", model: AdminModel, select: "name email" })
      .lean();

    // Log user activity
    // await logUserActivity(request, {
    //   userId: session.user._id,
    //   role: session.user.role,
    //   actionType: "create",
    //   entityType: "pos-session",
    //   entityId: posSession._id.toString(),
    //   description: `Started POS session with opening cash: ${opening_cash}`,
    //   ipAddress:
    //     request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    //     "unknown",
    //   userAgent: request.headers.get("user-agent") || "unknown",
    //   metadata: {
    //     opening_cash,
    //     notes,
    //     start_time: posSession.start_time,
    //   },
    // }).catch(console.error);

    return createSuccessResponse(populatedSession, StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
