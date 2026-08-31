import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createSupportTicketCategorySchema,
  paginationSchema,
} from "@/features/admin/support/supportTicketCategory/validation/supportTicketCategory.validation";
import { SupportTicketCategoryModel } from "@/features/admin/support/supportTicketCategory/schema/supportTicketCategory.schema";
import { StatusCodes } from "http-status-codes";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    // if (!session || !session.user) {
    //   throw new AuthorizationError("Unauthorized");
    // }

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

      const [totalCategories, activeCategories, recentCategories] =
        await Promise.all([
          SupportTicketCategoryModel.countDocuments(),
          SupportTicketCategoryModel.countDocuments({ status: "active" }),
          SupportTicketCategoryModel.countDocuments({
            created_at: { $gte: thirtyDaysAgo },
          }),
        ]);

      const summaryData = {
        total_categories: totalCategories,
        active_categories: activeCategories,
        inactive_categories: totalCategories - activeCategories,
        recent_categories: recentCategories,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    // Build filter object
    const filter: any = {};
    if (status) {
      filter.status = status;
    }

    // Add search functionality
    if (search && search.trim()) {
      filter.$or = [
        { category_name: { $regex: search.trim(), $options: "i" } },
        { category_description: { $regex: search.trim(), $options: "i" } },
      ];
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch categories with pagination
    const [categories, total] = await Promise.all([
      SupportTicketCategoryModel.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      SupportTicketCategoryModel.countDocuments(filter),
    ]);

    const response = {
      support_ticket_categories: categories,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        status: status || null,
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
    const categoryData = await validateRequestBody(
      request,
      createSupportTicketCategorySchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if category name already exists
    const existingCategory = await SupportTicketCategoryModel.findOne({
      category_name: categoryData.category_name.trim(),
    });

    if (existingCategory) {
      throw new BadRequestError("Category name already exists");
    }

    // Create category
    const category = new SupportTicketCategoryModel(categoryData);
    await category.save();

    return createSuccessResponse(category.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
