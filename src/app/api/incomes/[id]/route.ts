import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateIncomeSchema } from "@/features/admin/incomes/income/validation/income.validation";
import { IncomeModel } from "@/features/admin/incomes/income/schema/income.schema";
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
        { message: "Invalid income ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Find income by ID with populated purpose
    const income = await IncomeModel.findById(params.id)
      .populate("purpose")
      .lean();

    if (!income) {
      return createSuccessResponse(
        { message: "Income not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(income);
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
        { message: "Invalid income ID format" },
        StatusCodes.BAD_REQUEST
      );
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
        return createSuccessResponse(
          { message: "Invalid income purpose" },
          StatusCodes.BAD_REQUEST
        );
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
      return createSuccessResponse(
        { message: "Income not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(income.toJSON());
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
        { message: "Invalid income ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Delete income
    const income = await IncomeModel.findByIdAndDelete(params.id);

    if (!income) {
      return createSuccessResponse(
        { message: "Income not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse({ message: "Income deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
