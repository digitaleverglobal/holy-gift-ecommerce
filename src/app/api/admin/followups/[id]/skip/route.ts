import { connectToDatabase } from "@/database/db";
import { FollowUpModel } from "@/features/admin/followups/schema/followUpSchema";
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
import { Types } from "mongoose";

/**
 * POST - Skip a follow-up with optional reason
 * This marks the follow-up as skipped and records the reason
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    // Allow superadmin, admin, and employee to skip follow-ups
    if (!["superadmin", "admin", "employee"].includes(currentUser.role)) {
      throw new AuthorizationError(
        "Only authorized staff can skip follow-ups"
      );
    }

    await connectToDatabase();

    const { id } = await params;

    // Validate follow-up ID
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundError("Invalid follow-up ID");
    }

    // Parse request body
    const body = await request.json();
    const { reason } = body;

    // Find the follow-up
    const followup = await FollowUpModel.findById(id);

    if (!followup) {
      throw new NotFoundError("Follow-up not found");
    }

    // Check if already skipped
    if (followup.skip_followup) {
      return createSuccessResponse(
        {
          message: "Follow-up is already skipped",
          skip_date: followup.skip_date,
          skip_reason: followup.skip_reason,
        },
        200,
        "Follow-up already skipped"
      );
    }

    // Update follow-up with skip information
    followup.skip_followup = true;
    followup.skip_reason = reason || "";
    followup.skip_date = new Date();
    followup.skip_created_by = new Types.ObjectId(currentUser._id);
    followup.updated_at = new Date();

    await followup.save();

    return createSuccessResponse(
      {
        followupId: followup._id,
        skip_date: followup.skip_date,
        skip_reason: followup.skip_reason,
      },
      200,
      "Follow-up skipped successfully"
    );
  } catch (error) {
    console.error("Error skipping follow-up:", error);
    return handleApiError(error);
  }
}

/**
 * DELETE - Unskip a follow-up (restore it)
 * This removes the skip status and allows the follow-up to be active again
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    // Allow superadmin, admin, and employee to unskip follow-ups
    if (!["superadmin", "admin", "employee"].includes(currentUser.role)) {
      throw new AuthorizationError(
        "Only authorized staff can restore follow-ups"
      );
    }

    await connectToDatabase();

    const { id } = await params;

    // Validate follow-up ID
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundError("Invalid follow-up ID");
    }

    // Find the follow-up
    const followup = await FollowUpModel.findById(id);

    if (!followup) {
      throw new NotFoundError("Follow-up not found");
    }

    // Check if it's actually skipped
    if (!followup.skip_followup) {
      return createSuccessResponse(
        { message: "Follow-up is not skipped" },
        200,
        "Follow-up is not skipped"
      );
    }

    // Remove skip information
    followup.skip_followup = false;
    followup.skip_reason = undefined;
    followup.skip_date = undefined;
    followup.skip_created_by = undefined;
    followup.updated_at = new Date();

    await followup.save();

    return createSuccessResponse(
      { followupId: followup._id },
      200,
      "Follow-up restored successfully"
    );
  } catch (error) {
    console.error("Error restoring follow-up:", error);
    return handleApiError(error);
  }
}
