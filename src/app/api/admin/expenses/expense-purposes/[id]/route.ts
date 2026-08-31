import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateExpensePurposeSchema } from "@/features/admin/expenses/expensePurpose/validation/expensePurpose.validation";
import { ExpensePurposeModel } from "@/features/admin/expenses/expensePurpose/schema/expensePurpose.schema";
import mongoose from "mongoose";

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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid expense purpose ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find expense purpose by ID
    const expensePurpose = await ExpensePurposeModel.findById(params.id).lean();

    if (!expensePurpose) {
      throw new BadRequestError("Expense purpose not found");
    }

    return createSuccessResponse(expensePurpose);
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
      throw new BadRequestError("Invalid expense purpose ID format");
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
        throw new BadRequestError("Purpose already exists");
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
      throw new NotFoundError("Expense purpose not found");
    }

    return createSuccessResponse(expensePurpose.toJSON());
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
      throw new BadRequestError("Invalid expense purpose ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete expense purpose
    const expensePurpose = await ExpensePurposeModel.findByIdAndDelete(
      params.id
    );

    if (!expensePurpose) {
      throw new NotFoundError("Expense purpose not found");
    }

    return createSuccessResponse({
      message: "Expense purpose deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
