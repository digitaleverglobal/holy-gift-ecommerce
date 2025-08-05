import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateExpenseSchema } from "@/features/admin/expenses/expense/validation/expense.validation";
import { ExpenseModel } from "@/features/admin/expenses/expense/schema/expense.schema";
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
        { message: "Invalid expense ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Find expense by ID with populated purpose
    const expense = await ExpenseModel.findById(params.id)
      .populate("purpose")
      .lean();

    if (!expense) {
      return createSuccessResponse(
        { message: "Expense not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(expense);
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
        { message: "Invalid expense ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Validate request body
    const updateData = await validateRequestBody(request, updateExpenseSchema);

    // Connect to database
    await connectToDatabase();

    // If purpose is being updated, verify it exists
    if (updateData.purpose) {
      const purposeExists = await ExpensePurposeModel.findById(
        updateData.purpose
      );
      if (!purposeExists) {
        return createSuccessResponse(
          { message: "Invalid expense purpose" },
          StatusCodes.BAD_REQUEST
        );
      }
    }

    // Convert expense_date string to Date if provided
    if (updateData.expense_date) {
      updateData.expense_date = new Date(updateData.expense_date) as any;
    }

    // Update expense
    const expense = await ExpenseModel.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    ).populate("purpose");

    if (!expense) {
      return createSuccessResponse(
        { message: "Expense not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(expense.toJSON());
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
        { message: "Invalid expense ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Delete expense
    const expense = await ExpenseModel.findByIdAndDelete(params.id);

    if (!expense) {
      return createSuccessResponse(
        { message: "Expense not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse({ message: "Expense deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
