import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { validateSearchParams } from "@/utils/validation";
import { paginationSchema } from "@/features/auth/validation/user.validation";
import { getServerAuthSession } from "@/lib/authOptions";
import { EmployeeRequestModel } from "@/features/admin/employee-requests/schema/employee-request.schema";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Validate query parameters
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { createdAt: -1 };

    // Build filter query
    const filterQuery: any = {};

    // Search filter (name or email)
    if (search) {
      filterQuery.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    // Status filter
    if (status && status !== "all") {
      filterQuery.status = status;
    }

    // Fetch requests with pagination and filtering
    const [requests, total] = await Promise.all([
      EmployeeRequestModel.find(filterQuery)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      EmployeeRequestModel.countDocuments(filterQuery),
    ]);

    const response = {
      requests,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}
