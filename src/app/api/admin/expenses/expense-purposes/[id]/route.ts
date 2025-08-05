import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateExpensePurposeSchema } from "@/features/admin/expenses/expensePurpose/validation/expensePurpose.validation";
import { ExpensePurposeModel } from "@/features/admin/expenses/expensePurpose/schema/expensePurpose.schema";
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
        { message: "Invalid expense purpose ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Find expense purpose by ID
    const expensePurpose = await ExpensePurposeModel.findById(params.id).lean();

    if (!expensePurpose) {
      return createSuccessResponse(
        { message: "Expense purpose not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(expensePurpose);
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
        { message: "Invalid expense purpose ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateExpensePurposeSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if purpose is being updated and already exists
    if (updateData.purpose) {
      const existingPurpose = await ExpensePurposeModel.findOne({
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

    // Update expense purpose
    const expensePurpose = await ExpensePurposeModel.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!expensePurpose) {
      return createSuccessResponse(
        { message: "Expense purpose not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(expensePurpose.toJSON());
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
        { message: "Invalid expense purpose ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Delete expense purpose
    const expensePurpose = await ExpensePurposeModel.findByIdAndDelete(
      params.id
    );

    if (!expensePurpose) {
      return createSuccessResponse(
        { message: "Expense purpose not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse({
      message: "Expense purpose deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
