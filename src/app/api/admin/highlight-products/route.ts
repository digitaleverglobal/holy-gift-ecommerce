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
  createHighlightProductSchema,
  paginationSchema,
} from "@/features/admin/highlight-products/validation";
import { HighlightProductModel } from "@/features/admin/highlight-products/schema/highlightProduct.schema";
import { HighlightProductTypeModel } from "@/features/admin/highlight-products/schema/highlightProductType.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { StatusCodes } from "http-status-codes";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

/**
 * GET /api/admin/highlight-products
 * Get all highlight products with optional filtering and pagination
 */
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
        totalHighlightProducts,
        activeHighlightProducts,
        inactiveHighlightProducts,
        recentHighlightProducts,
      ] = await Promise.all([
        HighlightProductModel.countDocuments(),
        HighlightProductModel.countDocuments({ status: "active" }),
        HighlightProductModel.countDocuments({ status: "inactive" }),
        HighlightProductModel.countDocuments({
          created_at: { $gte: thirtyDaysAgo },
        }),
      ]);

      const summaryData = {
        total_highlight_products: totalHighlightProducts,
        active_highlight_products: activeHighlightProducts,
        inactive_highlight_products: inactiveHighlightProducts,
        recent_highlight_products: recentHighlightProducts,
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
    const highlightTypeId = searchParams.get("highlight_type_id");
    const includeProduct = searchParams.get("include_product") === "true";

    // Build filter object
    const filter: any = {};

    // Search functionality
    if (search) {
      // Since highlight products don't have direct text fields, we can search in related data
      // For now, we'll skip text search or implement it based on populated fields
    }

    // Filter by status
    if (status && ["active", "inactive"].includes(status)) {
      filter.status = status;
    }

    // Filter by highlight type
    if (highlightTypeId) {
      filter.highlight_type_id = highlightTypeId;
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { highlight_type_id: 1, display_order: 1 };

    // Fetch highlight products with pagination
    let highlightProductsQuery = HighlightProductModel.find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(limit);

    if (includeProduct) {
      highlightProductsQuery = highlightProductsQuery
        .populate({
          path: "product_id",
          select: "title slug images regular_price special_price status",
        })
        .populate({
          path: "highlight_type_id",
          select: "title title_color display_order",
        });
    }

    const [highlightProducts, total] = await Promise.all([
      highlightProductsQuery.lean(),
      HighlightProductModel.countDocuments(filter),
    ]);

    const response = {
      highlight_products: highlightProducts,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        search: search || null,
        status: status || null,
        highlight_type_id: highlightTypeId || null,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/admin/highlight-products
 * Add a product to a highlight product type
 */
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
    const highlightProductData = await validateRequestBody(
      request,
      createHighlightProductSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if highlight type exists
    const highlightType = await HighlightProductTypeModel.findById(
      highlightProductData.highlight_type_id
    );
    if (!highlightType) {
      throw new BadRequestError("Highlight product type not found");
    }

    // Check if product exists
    const product = await ProductModel.findById(
      highlightProductData.product_id
    );
    if (!product) {
      throw new BadRequestError("Product not found");
    }

    // Check if product is already in this highlight type
    const existingHighlightProduct = await HighlightProductModel.findOne({
      highlight_type_id: highlightProductData.highlight_type_id,
      product_id: highlightProductData.product_id,
    });

    if (existingHighlightProduct) {
      throw new BadRequestError(
        "Product is already added to this highlight type"
      );
    }

    // Check if max products limit is reached
    const currentProductCount = await HighlightProductModel.countDocuments({
      highlight_type_id: highlightProductData.highlight_type_id,
      status: "active",
    });

    if (currentProductCount >= highlightType.max_products) {
      throw new BadRequestError(
        `Maximum ${highlightType.max_products} products allowed for this highlight type`
      );
    }

    // Check if display order already exists for this highlight type
    const existingOrder = await HighlightProductModel.findOne({
      highlight_type_id: highlightProductData.highlight_type_id,
      display_order: highlightProductData.display_order,
      status: "active",
    });

    if (existingOrder) {
      throw new BadRequestError(
        "Display order already exists for this highlight type"
      );
    }

    // Create highlight product using Mongoose model
    const highlightProduct = new HighlightProductModel(highlightProductData);
    await highlightProduct.save();

    // Populate the saved document for response
    await highlightProduct.populate([
      {
        path: "product_id",
        select: "title slug images regular_price special_price status",
      },
      {
        path: "highlight_type_id",
        select: "title title_color display_order",
      },
    ]);

    return createSuccessResponse(
      highlightProduct.toJSON(),
      StatusCodes.CREATED
    );
  } catch (error) {
    return handleApiError(error);
  }
}
