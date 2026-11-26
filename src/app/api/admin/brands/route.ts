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
  createBrandSchema,
  paginationSchema,
} from "@/features/admin/brands/validation/brand.validation";
import { BrandModel } from "@/features/admin/brands/schema/brand.schema";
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      // Check if summary is requested
      const searchParams = new URL(request.url).searchParams;
      const summary = searchParams.get("summary");

      if (summary === "true") {
        // Return empty summary
        return createSuccessResponse({
          total_brands: 0,
          active_brands: 0,
          inactive_brands: 0,
          recent_brands: 0,
        });
      }

      // Return empty brands list
      return createSuccessResponse({
        brands: [],
        pagination: {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
        },
        filters: {
          search: null,
          status: null,
        },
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

      const [totalBrands, activeBrands, inactiveBrands, recentBrands] =
        await Promise.all([
          BrandModel.countDocuments(),
          BrandModel.countDocuments({ status: "active" }),
          BrandModel.countDocuments({ status: "inactive" }),
          BrandModel.countDocuments({ created_at: { $gte: thirtyDaysAgo } }),
        ]);

      const summaryData = {
        total_brands: totalBrands,
        active_brands: activeBrands,
        inactive_brands: inactiveBrands,
        recent_brands: recentBrands,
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

    // Search functionality
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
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

    // Fetch brands with pagination
    const [brands, total] = await Promise.all([
      BrandModel.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
      BrandModel.countDocuments(filter),
    ]);

    // Get product count for each brand using aggregation
    const { ProductModel } = await import(
      "@/features/admin/products/schema/product.schema"
    );
    const productCounts = await ProductModel.aggregate([
      {
        $group: {
          _id: "$brand",
          count: { $sum: 1 },
        },
      },
    ]);

    // Create a map of brand ID to product count
    const countMap: Record<string, number> = {};
    productCounts.forEach((item) => {
      if (item._id) {
        countMap[item._id.toString()] = item.count;
      }
    });

    // Add product count to each brand
    const brandsWithCount = brands.map((brand: any) => {
      const brandIdString = brand._id.toString();
      const productCount = countMap[brandIdString] || 0;
      return {
        ...brand,
        productCount,
      };
    });

    const response = {
      brands: brandsWithCount,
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
  const denied = await permissionGate([PERMISSIONS.BRANDS.VIEW]);
  if (denied) return denied;

  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Parse FormData
    const formData = await request.formData();

    // Extract image file
    const imageFile = formData.get("image_file") as File | null;

    // Remove image file from formData and build brand data object
    if (imageFile) {
      formData.delete("image_file");
    }

    // Build brand data from remaining form fields
    const brandData: any = {};
    formData.forEach((value, key) => {
      if (key === "priority") {
        brandData[key] = Number.parseInt(value as string);
      } else {
        brandData[key] = value;
      }
    });

    // Connect to database
    await connectToDatabase();

    // Check if title already exists
    const existingBrand = await BrandModel.findOne({
      title: { $regex: new RegExp(`^${brandData.title}$`, "i") },
    });

    if (existingBrand) {
      throw new BadRequestError("Brand title already exists");
    }

    // Check if slug already exists
    const existingSlug = await BrandModel.findOne({
      slug: brandData.slug,
    });

    if (existingSlug) {
      throw new BadRequestError(
        "Brand slug already exists. Please use a different slug."
      );
    }

    // Upload image to DigitalOcean Spaces if provided
    if (imageFile) {
      const uploadResult = await uploadToSpaces({
        file: imageFile,
        folderName: "brands",
      });

      if (!uploadResult.success) {
        throw new BadRequestError(
          `Failed to upload image: ${uploadResult.error}`
        );
      }

      // Store relative path in database
      brandData.image = uploadResult.relativePath;
    }

    // Create brand using Mongoose model
    const brand = new BrandModel(brandData);
    await brand.save();

    return createSuccessResponse(brand.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
