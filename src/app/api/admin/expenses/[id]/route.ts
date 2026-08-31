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
import { updateExpenseSchema } from "@/features/admin/expenses/expense/validation/expense.validation";
import { ExpenseModel } from "@/features/admin/expenses/expense/schema/expense.schema";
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
      throw new BadRequestError("Invalid expense ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find expense by ID with populated purpose
    const expense = await ExpenseModel.findById(params.id)
      .populate("purpose")
      .lean();

    if (!expense) {
      throw new NotFoundError("Expense not found");
    }

    return createSuccessResponse(expense);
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
      throw new BadRequestError("Invalid expense ID format");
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
        throw new BadRequestError("Invalid expense purpose");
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
      throw new NotFoundError("Expense not found");
    }

    return createSuccessResponse(expense.toJSON());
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
      throw new BadRequestError("Invalid expense ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete expense
    const expense = await ExpenseModel.findByIdAndDelete(params.id);

    if (!expense) {
      throw new NotFoundError("Expense not found");
    }

    return createSuccessResponse({ message: "Expense deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
