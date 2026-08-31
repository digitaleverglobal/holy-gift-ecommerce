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
  createExpensePurposeSchema,
  paginationSchema,
} from "@/features/admin/expenses/expensePurpose/validation/expensePurpose.validation";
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
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const [totalPurposes, recentPurposes] = await Promise.all([
        ExpensePurposeModel.countDocuments(),
        ExpensePurposeModel.countDocuments({
          created_at: { $gte: thirtyDaysAgo },
        }),
      ]);

      const summaryData = {
        total_purposes: totalPurposes,
        recent_purposes: recentPurposes,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get search parameter
    const search = searchParams.get("search");

    // Build filter object
    const filter: any = {};

    // Search functionality - use regex for partial matching
    if (search) {
      filter.purpose = { $regex: search, $options: "i" };
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch expense purposes with pagination
    const [expensePurposes, total] = await Promise.all([
      ExpensePurposeModel.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ExpensePurposeModel.countDocuments(filter),
    ]);

    const response = {
      expense_purposes: expensePurposes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        search: search || null,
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
    const expensePurposeData = await validateRequestBody(
      request,
      createExpensePurposeSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if purpose already exists
    const existingPurpose = await ExpensePurposeModel.findOne({
      purpose: expensePurposeData.purpose.trim(),
    });

    if (existingPurpose) {
      throw new BadRequestError("Purpose already exists");
    }

    // Create expense purpose using Mongoose model
    const expensePurpose = new ExpensePurposeModel({
      purpose: expensePurposeData.purpose.trim(),
    });
    await expensePurpose.save();

    return createSuccessResponse(expensePurpose.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
