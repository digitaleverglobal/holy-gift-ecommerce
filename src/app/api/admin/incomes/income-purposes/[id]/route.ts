import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateIncomePurposeSchema } from "@/features/admin/incomes/incomePurpose/validation/incomePurpose.validation";
import { IncomePurposeModel } from "@/features/admin/incomes/incomePurpose/schema/incomePurpose.schema";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return createSuccessResponse(
        { message: "Invalid income purpose ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Find income purpose by ID
    const incomePurpose = await IncomePurposeModel.findById(params.id).lean();

    if (!incomePurpose) {
      return createSuccessResponse(
        { message: "Income purpose not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(incomePurpose);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return createSuccessResponse(
        { message: "Invalid income purpose ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateIncomePurposeSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if purpose is being updated and already exists
    if (updateData.purpose) {
      const existingPurpose = await IncomePurposeModel.findOne({
        purpose: updateData.purpose.trim(),
        _id: { $ne: params.id },
      });

      if (existingPurpose) {
        return createSuccessResponse(
          { message: "Purpose already exists" },
          StatusCodes.BAD_REQUEST
        );
      }

      updateData.purpose = updateData.purpose.trim();
    }

    // Update income purpose
    const incomePurpose = await IncomePurposeModel.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!incomePurpose) {
      return createSuccessResponse(
        { message: "Income purpose not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(incomePurpose.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return createSuccessResponse(
        { message: "Invalid income purpose ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Check if income purpose is being used by any incomes
    const IncomeModel = (
      await import("@/features/admin/incomes/income/schema/income.schema")
    ).IncomeModel;
    const incomesUsingPurpose = await IncomeModel.find({
      purpose: params.id,
    }).countDocuments();

    if (incomesUsingPurpose > 0) {
      return createSuccessResponse(
        {
          message:
            "Cannot delete income purpose. It is being used by one or more income records.",
        },
        StatusCodes.BAD_REQUEST
      );
    }

    // Delete income purpose
    const incomePurpose = await IncomePurposeModel.findByIdAndDelete(params.id);

    if (!incomePurpose) {
      return createSuccessResponse(
        { message: "Income purpose not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse({
      message: "Income purpose deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
