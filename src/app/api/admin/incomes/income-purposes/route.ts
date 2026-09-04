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
  createIncomePurposeSchema,
  paginationSchema,
} from "@/features/admin/incomes/incomePurpose/validation/incomePurpose.validation";
import { IncomePurposeModel } from "@/features/admin/incomes/incomePurpose/schema/incomePurpose.schema";
import { StatusCodes } from "http-status-codes";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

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
        IncomePurposeModel.countDocuments(),
        IncomePurposeModel.countDocuments({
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

    // Fetch income purposes with pagination
    const [incomePurposes, total] = await Promise.all([
      IncomePurposeModel.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      IncomePurposeModel.countDocuments(filter),
    ]);

    const response = {
      income_purposes: incomePurposes,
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
    const incomePurposeData = await validateRequestBody(
      request,
      createIncomePurposeSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if purpose already exists
    const existingPurpose = await IncomePurposeModel.findOne({
      purpose: incomePurposeData.purpose.trim(),
    });

    if (existingPurpose) {
      throw new BadRequestError("Income purpose already exists");
    }

    // Create income purpose using Mongoose model
    const incomePurpose = new IncomePurposeModel({
      purpose: incomePurposeData.purpose.trim(),
    });
    await incomePurpose.save();

    return createSuccessResponse(incomePurpose.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
