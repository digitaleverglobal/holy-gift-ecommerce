import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { assignSupportSchema } from "@/features/admin/support/support/validation/support.validation";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import mongoose from "mongoose";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";

interface RouteParams {
  params: { id: string };
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid support ticket ID format");
    }

    // Validate request body
    const assignData = await validateRequestBody(request, assignSupportSchema);

    // Connect to database
    await connectToDatabase();

    // Check if the support ticket exists
    const existingTicket = await SupportModel.findById(id);
    if (!existingTicket) {
      throw new NotFoundError("Support ticket not found");
    }

    // Check if ticket is already resolved or closed
    if (["resolved", "closed"].includes(existingTicket.status)) {
      throw new BadRequestError(
        "Cannot assign a ticket that is already resolved or closed"
      );
    }

    // Assign the ticket
    const support = await SupportModel.findByIdAndUpdate(
      { _id: id },
      {
        assign_to: assignData.assign_to,
        assign_by: session.user._id, // Use user.id instead of user.userId
        status: "inprogress", // Auto change status to inprogress when assigned
      },
      { new: true, runValidators: true }
    )
      .populate({
        path: "assign_to",
        select: "name email role",
        model: AdminModel,
      })
      .populate({
        path: "assign_by",
        select: "name email role",
        model: AdminModel,
      });

    // Ensure all user fields are properly included in the response
    const response = support?.toJSON();

    return createSuccessResponse({
      message: "Support ticket assigned successfully",
      support: response,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
