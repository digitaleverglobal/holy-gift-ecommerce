import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateSupportSchema } from "@/features/admin/support/support/validation/support.validation";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import mongoose from "mongoose";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid support ticket ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find support ticket by ID with populated fields (remove user populations)
    const support = await SupportModel.findById(params.id)
      .populate("support_category")
      .lean();

    if (!support) {
      throw new NotFoundError("Support ticket not found");
    }

    return createSuccessResponse(support);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid support ticket ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(request, updateSupportSchema);

    // Connect to database
    await connectToDatabase();

    // If status is being changed to resolved or closed, set completed_by
    if (
      updateData.status &&
      ["resolved", "closed"].includes(updateData.status)
    ) {
      updateData.completed_by = session.user._id; // Use user.id instead of user.userId
    }

    // Update support ticket
    const support = await SupportModel.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate("support_category");

    if (!support) {
      throw new NotFoundError("Support ticket not found");
    }

    return createSuccessResponse(support.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid support ticket ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete support ticket
    const support = await SupportModel.findByIdAndDelete(params.id);

    if (!support) {
      throw new NotFoundError("Support ticket not found");
    }

    return createSuccessResponse({
      message: "Support ticket deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
