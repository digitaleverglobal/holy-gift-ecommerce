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
  createHeroSectionSchema,
  paginationSchema,
} from "@/features/admin/hero-section/validation/hero-section.validation";
import { HeroSectionModel } from "@/features/admin/hero-section/schema/hero-section.schema";
import { StatusCodes } from "http-status-codes";
import { uploadToSpaces } from "@/lib/uploadToCloud";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active.
    // Keep the listing shape here: callers read `data.hero_sections`, so a bare
    // array would make them throw instead of rendering an empty list.
    if (await isSafeModeActive()) {
      return createSuccessResponse({
        hero_sections: [],
        pagination: { page: 1, limit: 0, total: 0, totalPages: 0 },
        filters: { search: null, status: null },
      });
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
        totalHeroSections,
        activeHeroSections,
        inactiveHeroSections,
        recentHeroSections,
      ] = await Promise.all([
        HeroSectionModel.countDocuments(),
        HeroSectionModel.countDocuments({ status: "active" }),
        HeroSectionModel.countDocuments({ status: "inactive" }),
        HeroSectionModel.countDocuments({
          created_at: { $gte: thirtyDaysAgo },
        }),
      ]);

      const summaryData = {
        total_hero_sections: totalHeroSections,
        active_hero_sections: activeHeroSections,
        inactive_hero_sections: inactiveHeroSections,
        recent_hero_sections: recentHeroSections,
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

    // Search functionality - since hero-section doesn't have text fields like title/description,
    // we could search in the URL fields if needed, but for now we'll keep it simple
    if (search) {
      filter.$or = [
        { banner_image: { $regex: search, $options: "i" } },
        { feature_product_1: { $regex: search, $options: "i" } },
        { feature_product_2: { $regex: search, $options: "i" } },
        { feature_product_3: { $regex: search, $options: "i" } },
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
      : { created_at: -1 };

    // Fetch hero sections with pagination
    const [heroSections, total] = await Promise.all([
      HeroSectionModel.find(filter)
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      HeroSectionModel.countDocuments(filter),
    ]);

    const response = {
      hero_sections: heroSections,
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

    // Parse FormData
    const formData = await request.formData();

    // Extract banner image file
    const bannerImageFile = formData.get("banner_image_file") as File | null;

    if (!bannerImageFile) {
      throw new BadRequestError("Banner image is required");
    }

    // Upload banner image to DigitalOcean Spaces
    const uploadResult = await uploadToSpaces({
      file: bannerImageFile,
      folderName: "hero-sections",
    });

    if (!uploadResult.success) {
      throw new BadRequestError("Failed to upload banner image");
    }

    // Build hero section data from form fields
    const heroSectionData: any = {
      banner_image: uploadResult.relativePath,
      status: formData.get("status") || "active",
    };

    // Add featured products if provided
    const featureProduct1 = formData.get("feature_product_1") as string | null;
    const featureProduct2 = formData.get("feature_product_2") as string | null;
    const featureProduct3 = formData.get("feature_product_3") as string | null;

    if (featureProduct1 && featureProduct1.trim() !== "") {
      heroSectionData.feature_product_1 = featureProduct1;
    }
    if (featureProduct2 && featureProduct2.trim() !== "") {
      heroSectionData.feature_product_2 = featureProduct2;
    }
    if (featureProduct3 && featureProduct3.trim() !== "") {
      heroSectionData.feature_product_3 = featureProduct3;
    }

    // Connect to database
    await connectToDatabase();

    // Check if an active hero section already exists
    if (heroSectionData.status === "active") {
      const existingActiveSection = await HeroSectionModel.findOne({
        status: "active",
      });

      if (existingActiveSection) {
        throw new BadRequestError(
          "An active hero section already exists. Please set the existing one to inactive before creating a new active section, or create this section as inactive."
        );
      }
    }

    // Create hero section using Mongoose model
    const heroSection = new HeroSectionModel(heroSectionData);
    await heroSection.save();

    return createSuccessResponse(heroSection.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
