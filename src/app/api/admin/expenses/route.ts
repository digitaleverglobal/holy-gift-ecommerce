import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createExpenseSchema,
  paginationSchema,
} from "@/features/admin/expenses/expense/validation/expense.validation";
import { ExpenseModel } from "@/features/admin/expenses/expense/schema/expense.schema";
import { ExpensePurposeModel } from "@/features/admin/expenses/expensePurpose/schema/expensePurpose.schema";
import { StatusCodes } from "http-status-codes";

export async function GET(request: NextRequest) {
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

    // Connect to database
    await connectToDatabase();

    // Check if summary is requested
    const searchParams = new URL(request.url).searchParams;
    const summary = searchParams.get("summary");

    if (summary === "true") {
      // Return summary data
      const currentMonth = new Date();
      currentMonth.setDate(1);
      currentMonth.setHours(0, 0, 0, 0);

      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      // Get date range parameters for filtering
      const start_date = searchParams.get("start_date");
      const end_date = searchParams.get("end_date");

      // Build filter for date range if provided
      const dateFilter: any = {};
      if (start_date || end_date) {
        dateFilter.expense_date = {};
        if (start_date) {
          dateFilter.expense_date.$gte = new Date(start_date);
        }
        if (end_date) {
          dateFilter.expense_date.$lte = new Date(end_date);
        }
      }

      const [
        totalExpenses,
        totalAmountResult,
        currentMonthExpenses,
        currentMonthAmountResult,
        recentExpenses,
        topPurposes,
        // Add filtered totals for date range
        filteredExpenses,
        filteredAmountResult,
      ] = await Promise.all([
        ExpenseModel.countDocuments(),
        ExpenseModel.aggregate([
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        ExpenseModel.countDocuments({ expense_date: { $gte: currentMonth } }),
        ExpenseModel.aggregate([
          { $match: { expense_date: { $gte: currentMonth } } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        ExpenseModel.countDocuments({ created_at: { $gte: thirtyDaysAgo } }),
        ExpenseModel.getTotalAmountByPurpose(),
        // Filtered data based on date range
        Object.keys(dateFilter).length > 0
          ? ExpenseModel.countDocuments(dateFilter)
          : Promise.resolve(null),
        Object.keys(dateFilter).length > 0
          ? ExpenseModel.aggregate([
              { $match: dateFilter },
              { $group: { _id: null, total: { $sum: "$amount" } } },
            ])
          : Promise.resolve([]),
      ]);

      const summaryData = {
        total_expenses: totalExpenses,
        total_amount: totalAmountResult[0]?.total || 0,
        current_month_expenses: currentMonthExpenses,
        current_month_amount: currentMonthAmountResult[0]?.total || 0,
        recent_expenses: recentExpenses,
        top_purposes: topPurposes.slice(0, 5),
        // Add filtered data for date range
        filtered_expenses: filteredExpenses,
        filtered_amount: filteredAmountResult[0]?.total || 0,
        has_date_filter: Object.keys(dateFilter).length > 0,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const search = searchParams.get("search");
    const purpose = searchParams.get("purpose");
    const start_date = searchParams.get("start_date");
    const end_date = searchParams.get("end_date");
    const min_amount = searchParams.get("min_amount");
    const max_amount = searchParams.get("max_amount");

    // Build filter object
    const filter: any = {};

    // Search functionality - use regex for partial matching with proper escaping
    if (search) {
      // Escape special regex characters to prevent errors
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [{ expense_note: { $regex: escapedSearch, $options: "i" } }];
    }

    // Filter by purpose
    if (purpose) {
      filter.purpose = purpose;
    }

    // Date range filter
    if (start_date || end_date) {
      filter.expense_date = {};
      if (start_date) {
        filter.expense_date.$gte = new Date(start_date);
      }
      if (end_date) {
        filter.expense_date.$lte = new Date(end_date);
      }
    }

    // Amount range filter
    if (min_amount || max_amount) {
      filter.amount = {};
      if (min_amount) {
        filter.amount.$gte = parseFloat(min_amount);
      }
      if (max_amount) {
        filter.amount.$lte = parseFloat(max_amount);
      }
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch expenses with pagination
    const [expenses, total] = await Promise.all([
      ExpenseModel.find(filter)
        .populate("purpose")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ExpenseModel.countDocuments(filter),
    ]);

    const response = {
      expenses,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        search: search || null,
        purpose: purpose || null,
        start_date: start_date || null,
        end_date: end_date || null,
        min_amount: min_amount ? parseFloat(min_amount) : null,
        max_amount: max_amount ? parseFloat(max_amount) : null,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const expenseData = await validateRequestBody(request, createExpenseSchema);

    // Connect to database
    await connectToDatabase();

    // Verify that the purpose exists
    const purposeExists = await ExpensePurposeModel.findById(
      expenseData.purpose
    );
    if (!purposeExists) {
      throw new BadRequestError("Invalid expense purpose");
    }

    // Create expense using Mongoose model
    const expense = new ExpenseModel({
      ...expenseData,
      expense_date: new Date(expenseData.expense_date),
    });
    await expense.save();

    // Populate purpose before returning
    await expense.populate("purpose");

    return createSuccessResponse(expense.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
