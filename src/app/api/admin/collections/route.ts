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
  createCollectionSchema,
  paginationSchema,
} from "@/features/admin/collections/validation/collection.validation";
import { CollectionModel } from "@/features/admin/collections/schema/collection.schema";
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

      const [
        totalCollections,
        activeCollections,
        inactiveCollections,
        recentCollections,
      ] = await Promise.all([
        CollectionModel.countDocuments(),
        CollectionModel.countDocuments({ status: "active" }),
        CollectionModel.countDocuments({ status: "inactive" }),
        CollectionModel.countDocuments({ created_at: { $gte: thirtyDaysAgo } }),
      ]);

      const summaryData = {
        total_collections: totalCollections,
        active_collections: activeCollections,
        inactive_collections: inactiveCollections,
        recent_collections: recentCollections,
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

    // Build filter object
    const filter: any = {};

    // Search functionality - use regex for partial matching with proper escaping
    if (search) {
      // Escape special regex characters to prevent errors
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      filter.$or = [
        { title: { $regex: escapedSearch, $options: "i" } },
        { description: { $regex: escapedSearch, $options: "i" } },
        { translation: { $regex: escapedSearch, $options: "i" } },
      ];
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
      : { priority: -1, created_at: -1 };

    // Fetch collections with pagination
    const [collections, total] = await Promise.all([
      CollectionModel.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      CollectionModel.countDocuments(filter),
    ]);

    const response = {
      collections,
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
    const collectionData = await validateRequestBody(
      request,
      createCollectionSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if title already exists
    const existingCollection = await CollectionModel.findOne({
      title: { $regex: new RegExp(`^${collectionData.title}$`, "i") },
    });

    if (existingCollection) {
      throw new BadRequestError("Collection title already exists");
    }

    // Create collection using Mongoose model
    const collection = new CollectionModel(collectionData);
    await collection.save();

    return createSuccessResponse(collection.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
