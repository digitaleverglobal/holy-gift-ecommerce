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
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createIncomeSchema,
  paginationSchema,
} from "@/features/admin/incomes/income/validation/income.validation";
import { IncomeModel } from "@/features/admin/incomes/income/schema/income.schema";
import { IncomePurposeModel } from "@/features/admin/incomes/incomePurpose/schema/incomePurpose.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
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
        dateFilter.income_date = {};
        if (start_date) {
          dateFilter.income_date.$gte = new Date(start_date);
        }
        if (end_date) {
          dateFilter.income_date.$lte = new Date(end_date);
        }
      }

      const [
        totalIncomes,
        totalAmountResult,
        currentMonthIncomes,
        currentMonthAmountResult,
        recentIncomes,
        topPurposes,
        // Add filtered totals for date range
        filteredIncomes,
        filteredAmountResult,
      ] = await Promise.all([
        IncomeModel.countDocuments(),
        IncomeModel.aggregate([
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        IncomeModel.countDocuments({ income_date: { $gte: currentMonth } }),
        IncomeModel.aggregate([
          { $match: { income_date: { $gte: currentMonth } } },
          { $group: { _id: null, total: { $sum: "$amount" } } },
        ]),
        IncomeModel.countDocuments({ created_at: { $gte: thirtyDaysAgo } }),
        IncomeModel.getTotalAmountByPurpose(),
        // Filtered data based on date range
        Object.keys(dateFilter).length > 0
          ? IncomeModel.countDocuments(dateFilter)
          : Promise.resolve(null),
        Object.keys(dateFilter).length > 0
          ? IncomeModel.aggregate([
              { $match: dateFilter },
              { $group: { _id: null, total: { $sum: "$amount" } } },
            ])
          : Promise.resolve([]),
      ]);

      const summaryData = {
        total_incomes: totalIncomes,
        total_amount: totalAmountResult[0]?.total || 0,
        current_month_incomes: currentMonthIncomes,
        current_month_amount: currentMonthAmountResult[0]?.total || 0,
        recent_incomes: recentIncomes,
        top_purposes: topPurposes.slice(0, 5),
        // Add filtered data for date range
        filtered_incomes: filteredIncomes,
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

      filter.$or = [{ income_note: { $regex: escapedSearch, $options: "i" } }];
    }

    // Filter by purpose
    if (purpose) {
      filter.purpose = purpose;
    }

    // Date range filter
    if (start_date || end_date) {
      filter.income_date = {};
      if (start_date) {
        filter.income_date.$gte = new Date(start_date);
      }
      if (end_date) {
        filter.income_date.$lte = new Date(end_date);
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

    // Fetch incomes with pagination
    const [incomes, total] = await Promise.all([
      IncomeModel.find(filter)
        .populate("purpose")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      IncomeModel.countDocuments(filter),
    ]);

    const response = {
      incomes,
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
    const incomeData = await validateRequestBody(request, createIncomeSchema);

    // Connect to database
    await connectToDatabase();

    // Verify that the purpose exists
    const purposeExists = await IncomePurposeModel.findById(incomeData.purpose);
    if (!purposeExists) {
      throw new BadRequestError("Invalid income purpose");
    }

    // Create income using Mongoose model
    const income = new IncomeModel({
      ...incomeData,
      income_date: new Date(incomeData.income_date),
    });
    await income.save();

    // Populate purpose before returning
    await income.populate("purpose");

    return createSuccessResponse(income.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
