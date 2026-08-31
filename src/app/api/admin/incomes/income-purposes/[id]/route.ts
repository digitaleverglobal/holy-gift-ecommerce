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
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateIncomePurposeSchema } from "@/features/admin/incomes/incomePurpose/validation/incomePurpose.validation";
import { IncomePurposeModel } from "@/features/admin/incomes/incomePurpose/schema/incomePurpose.schema";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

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
      throw new BadRequestError("Invalid income purpose ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find income purpose by ID
    const incomePurpose = await IncomePurposeModel.findById(params.id).lean();

    if (!incomePurpose) {
      throw new NotFoundError("Income purpose not found");
    }

    return createSuccessResponse(incomePurpose);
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
      throw new BadRequestError("Invalid income purpose ID format");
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
        throw new BadRequestError("Purpose already exists");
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
      throw new NotFoundError("Income purpose not found");
    }

    return createSuccessResponse(incomePurpose.toJSON());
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
      throw new BadRequestError("Invalid income purpose ID format");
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
      throw new BadRequestError(
        "Cannot delete income purpose. It is being used by one or more income records."
      );
    }

    // Delete income purpose
    const incomePurpose = await IncomePurposeModel.findByIdAndDelete(params.id);

    if (!incomePurpose) {
      throw new NotFoundError("Income purpose not found");
    }

    return createSuccessResponse({
      message: "Income purpose deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
