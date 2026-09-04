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
import { updateIncomeSchema } from "@/features/admin/incomes/income/validation/income.validation";
import { IncomeModel } from "@/features/admin/incomes/income/schema/income.schema";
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
      throw new BadRequestError("Invalid income ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find income by ID with populated purpose
    const income = await IncomeModel.findById(params.id)
      .populate("purpose")
      .lean();

    if (!income) {
      throw new NotFoundError("Income not found");
    }

    return createSuccessResponse(income);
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
      throw new BadRequestError("Invalid income ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(request, updateIncomeSchema);

    // Connect to database
    await connectToDatabase();

    // If purpose is being updated, verify it exists
    if (updateData.purpose) {
      const purposeExists = await IncomePurposeModel.findById(
        updateData.purpose
      );
      if (!purposeExists) {
        throw new BadRequestError("Invalid income purpose");
      }
    }

    // Convert income_date string to Date if provided
    if (updateData.income_date) {
      updateData.income_date = new Date(updateData.income_date) as any;
    }

    // Update income
    const income = await IncomeModel.findByIdAndUpdate(params.id, updateData, {
      new: true,
      runValidators: true,
    }).populate("purpose");

    if (!income) {
      throw new NotFoundError("Income not found");
    }

    return createSuccessResponse(income.toJSON());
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
      throw new BadRequestError("Invalid income ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete income
    const income = await IncomeModel.findByIdAndDelete(params.id);

    if (!income) {
      throw new NotFoundError("Income not found");
    }

    return createSuccessResponse({ message: "Income deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
