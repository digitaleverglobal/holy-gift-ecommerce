import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createStaticPageSchema,
  paginationSchema,
} from "@/features/admin/static-page/validation/static-page.validation";
import { StaticPageModel } from "@/features/admin/static-page/schema/static-page.schema";
import { StatusCodes } from "http-status-codes";
import { uploadToSpaces } from "@/lib/uploadToCloud";

export async function GET(request: NextRequest) {
  try {
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database
    await connectToDatabase();

    // Validate query parameters
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order, search, status } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Build filter query
    const filter: any = {};

    // Status filter
    if (status !== "all") {
      filter.is_active = status === "active";
    }

    // Search filter
    if (search) {
      filter.$or = [
        { page_title: { $regex: search, $options: "i" } },
        { slug: { $regex: search, $options: "i" } },
        { content: { $regex: search, $options: "i" } },
      ];
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: any = {};
    sortObj[sort] = order === "asc" ? 1 : -1;

    // Execute queries
    const [staticPages, totalCount] = await Promise.all([
      StaticPageModel.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      StaticPageModel.countDocuments(filter),
    ]);

    // Calculate pagination info
    const totalPages = Math.ceil(totalCount / limit);
    const hasNextPage = page < totalPages;
    const hasPreviousPage = page > 1;

    const response = {
      static_pages: staticPages,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: totalCount,
        itemsPerPage: limit,
        hasNextPage,
        hasPreviousPage,
      },
    };

    return createSuccessResponse(response, StatusCodes.OK);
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

    // Parse FormData
    const formData = await request.formData();
    const coverImageFile = formData.get("cover_image_file") as File | null;

    // Extract other fields
    const staticPageData: any = {
      page_title: formData.get("page_title") as string,
      slug: (formData.get("slug") as string) || undefined,
      content: formData.get("content") as string,
      is_active: formData.get("is_active") === "true",
      video_url: (formData.get("video_url") as string) || undefined,
    };

    // Upload cover image if provided
    if (coverImageFile) {
      const uploadResult = await uploadToSpaces({
        file: coverImageFile,
        folderName: "static-pages",
      });
      staticPageData.cover_image = uploadResult.relativePath;
    }

    // Connect to database
    await connectToDatabase();

    // Create new static page
    const staticPage = new StaticPageModel(staticPageData);
    await staticPage.save();

    return createSuccessResponse(
      staticPage.toJSON(),
      StatusCodes.CREATED,
      "Static page created successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
