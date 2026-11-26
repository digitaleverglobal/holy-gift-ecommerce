import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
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
  createHighlightProductTypeSchema,
  paginationSchema,
} from "@/features/admin/highlight-products/validation";
import { HighlightProductTypeModel } from "@/features/admin/highlight-products/schema/highlightProductType.schema";
import { HighlightProductModel } from "@/features/admin/highlight-products/schema/highlightProduct.schema";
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

      const [
        totalHighlightProductTypes,
        activeHighlightProductTypes,
        inactiveHighlightProductTypes,
        recentHighlightProductTypes,
      ] = await Promise.all([
        HighlightProductTypeModel.countDocuments(),
        HighlightProductTypeModel.countDocuments({ status: "active" }),
        HighlightProductTypeModel.countDocuments({ status: "inactive" }),
        HighlightProductTypeModel.countDocuments({
          created_at: { $gte: thirtyDaysAgo },
        }),
      ]);

      const summaryData = {
        total_highlight_product_types: totalHighlightProductTypes,
        active_highlight_product_types: activeHighlightProductTypes,
        inactive_highlight_product_types: inactiveHighlightProductTypes,
        recent_highlight_product_types: recentHighlightProductTypes,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter and search parameters
    const search = searchParams.get("search");
    const status = searchParams.get("status");
    const includeProducts = searchParams.get("include_products") === "true";

    // Build filter object
    const filter: any = {};

    // Search functionality
    if (search) {
      filter.$or = [{ title: { $regex: search, $options: "i" } }];
    }

    // Filter by status
    if (status && ["active", "inactive"].includes(status)) {
      filter.status = status;
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { display_order: 1 };

    let highlightProductTypes;

    if (includeProducts) {
      // Get highlight types with their associated products using aggregation
      highlightProductTypes = await HighlightProductTypeModel.aggregate([
        { $match: filter },
        { $sort: sortObj },
        { $skip: skip },
        { $limit: limit },
        {
          $lookup: {
            from: "highlightproducts",
            let: { typeId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ["$highlight_type_id", "$$typeId"] },
                  status: "active",
                },
              },
              { $sort: { display_order: 1 } },
              {
                $lookup: {
                  from: "products",
                  localField: "product_id",
                  foreignField: "_id",
                  as: "product",
                  pipeline: [
                    {
                      $project: {
                        title: 1,
                        slug: 1,
                        images: 1,
                        regular_price: 1,
                        special_price: 1,
                        status: 1,
                      },
                    },
                  ],
                },
              },
              {
                $unwind: {
                  path: "$product",
                  preserveNullAndEmptyArrays: false,
                },
              },
            ],
            as: "products",
          },
        },
      ]);
    } else {
      // Get only highlight types with pagination
      highlightProductTypes = await HighlightProductTypeModel.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean();
    }

    // Get total count for pagination
    const total = await HighlightProductTypeModel.countDocuments(filter);

    const response = {
      highlight_product_types: highlightProductTypes,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        search: search || null,
        status: status || null,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.HIGHLIGHT.VIEW]);
  if (denied) return denied;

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

    // Validate request body
    const highlightProductTypeData = await validateRequestBody(
      request,
      createHighlightProductTypeSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if display order already exists for active types
    const existingType = await HighlightProductTypeModel.findOne({
      display_order: highlightProductTypeData.display_order,
      status: "active",
    });

    if (existingType) {
      throw new BadRequestError(
        "Display order already exists for active highlight product types"
      );
    }

    // Create highlight product type using Mongoose model
    const highlightProductType = new HighlightProductTypeModel(
      highlightProductTypeData
    );
    await highlightProductType.save();

    return createSuccessResponse(
      highlightProductType.toJSON(),
      StatusCodes.CREATED
    );
  } catch (error) {
    return handleApiError(error);
  }
}
