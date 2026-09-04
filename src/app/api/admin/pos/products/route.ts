import { NextRequest } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { ProductModel, ProductVariantModel } from "@/database/models";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      const { searchParams } = new URL(request.url);
      const page = parseInt(searchParams.get("page") || "1");
      const limit = parseInt(searchParams.get("limit") || "10");

      return createSuccessResponse({
        variants: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
      });
    }

    // Connect to database
    await connectToDatabase();

    // Get search parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const sort = searchParams.get("sort") || "created_at";
    const order = searchParams.get("order") || "desc";
    const search = searchParams.get("search") || "";
    const productId = searchParams.get("product_id");

    // Build filter
    const filter: any = {};
    if (productId) {
      filter.product_id = productId;
    }

    // Add search functionality
    if (search) {
      filter.$or = [
        { SKU: { $regex: search, $options: "i" } },
        { barcode: { $regex: search, $options: "i" } },
      ];
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    const sortObj: any = {};
    sortObj[sort] = order === "asc" ? 1 : -1;

    // Fetch variants with product details
    const [variants, total] = await Promise.all([
      ProductVariantModel.find(filter)
        .populate({
          path: "product_id",
          model: ProductModel,
          select: "title images status type brand category_id",
        })
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductVariantModel.countDocuments(filter),
    ]);

    // Filter only active products
    const activeVariants = variants.filter(
      (variant: any) =>
        variant.product_id && variant.product_id.status === "active"
    );

    const pagination = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };

    return createSuccessResponse({
      variants: activeVariants,
      pagination,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
