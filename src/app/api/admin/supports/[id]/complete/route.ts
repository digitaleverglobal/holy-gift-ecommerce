import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import mongoose from "mongoose";
import { BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";

interface RouteParams {
  params: { id: string };
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid support ticket ID format");
    }

    // Parse and validate request body manually
    const body = await request.json();

    // Validate status field
    if (!body.status || typeof body.status !== "string") {
      throw new BadRequestError("Status is required and must be a string");
    }

    if (!["resolved", "closed"].includes(body.status)) {
      throw new BadRequestError("Status must be either 'resolved' or 'closed'");
    }

    const completeData = { status: body.status };

    // Connect to database
    await connectToDatabase();

    // Check if the support ticket exists
    const existingTicket = await SupportModel.findById(id);
    if (!existingTicket) {
      throw new NotFoundError("Support ticket not found");
    }

    // Check if ticket is already in the requested status
    if (existingTicket.status === completeData.status) {
      throw new BadRequestError(
        `Support ticket is already ${completeData.status}`
      );
    }

    // Complete the ticket
    const support = await SupportModel.findByIdAndUpdate(
      id,
      {
        status: completeData.status,
        completed_by: user.id, // Automatically set to authenticated user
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
      })
      .populate({
        path: "completed_by",
        select: "name email role",
        model: AdminModel,
      });

    return createSuccessResponse({
      message: `Support ticket marked as ${completeData.status} successfully`,
      support: support,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
