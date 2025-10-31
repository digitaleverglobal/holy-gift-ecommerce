import { NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { CashInHandModel } from "@/features/admin/cashbook/cash-in-hand/schema/cash-in-hand.schema";
import { IncomeModel } from "@/features/admin/incomes/income/schema/income.schema";
import { ExpenseModel } from "@/features/admin/expenses/expense/schema/expense.schema";
import {
  createCashInHandSchema,
  paginationSchema,
} from "@/features/admin/cashbook/cash-in-hand/validation/cash-in-hand.validation";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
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

      const [
        totalCashInHand,
        totalAmountResult,
        currentMonthCashInHand,
        currentMonthAmountResult,
        recentCashInHand,
        totalIncomes,
        totalExpenses,
      ] = await Promise.all([
        CashInHandModel.countDocuments(),
        CashInHandModel.aggregate([
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        CashInHandModel.countDocuments({ cash_date: { $gte: currentMonth } }),
        CashInHandModel.aggregate([
          { $match: { cash_date: { $gte: currentMonth } } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        CashInHandModel.countDocuments({ created_at: { $gte: thirtyDaysAgo } }),
        IncomeModel.aggregate([
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        ExpenseModel.aggregate([
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
      ]);

      // Calculate balance: total cash in hand + total incomes - total expenses
      const totalCashAmount = totalAmountResult[0]?.total || 0;
      const totalIncomeAmount = totalIncomes[0]?.total || 0;
      const totalExpenseAmount = totalExpenses[0]?.total || 0;
      const calculatedBalance =
        totalCashAmount + totalIncomeAmount - totalExpenseAmount;

      const summaryData = {
        total_cash_in_hand: totalCashInHand,
        total_amount: totalCashAmount,
        current_month_cash_in_hand: currentMonthCashInHand,
        current_month_amount: currentMonthAmountResult[0]?.total || 0,
        recent_cash_in_hand: recentCashInHand,
        calculated_balance: calculatedBalance,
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

      filter.$or = [{ note: { $regex: escapedSearch, $options: "i" } }];
    }

    // Date range filter
    if (start_date || end_date) {
      filter.cash_date = {};
      if (start_date) {
        filter.cash_date.$gte = new Date(start_date);
      }
      if (end_date) {
        filter.cash_date.$lte = new Date(end_date);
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

    // Fetch cash in hand with pagination
    const [cashInHand, total] = await Promise.all([
      CashInHandModel.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      CashInHandModel.countDocuments(filter),
    ]);

    const response = {
      cash_in_hand: cashInHand,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        search: search || null,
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
    const cashInHandData = await validateRequestBody(
      request,
      createCashInHandSchema
    );

    // Connect to database
    await connectToDatabase();

    // Create cash in hand using Mongoose model
    const cashInHand = new CashInHandModel({
      ...cashInHandData,
      cash_date: new Date(cashInHandData.cash_date),
    });
    await cashInHand.save();

    return createSuccessResponse(cashInHand.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
