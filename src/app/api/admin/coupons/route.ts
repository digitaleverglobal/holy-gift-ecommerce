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
  createCouponSchema,
  paginationSchema,
} from "@/features/admin/coupons/validation/coupon.validation";
import { CouponModel } from "@/features/admin/coupons/schema/coupon.schema";
import { StatusCodes } from "http-status-codes";
import { ensureModelsRegistered } from "@/database/models";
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

    // Connect to database and ensure models are registered
    await connectToDatabase();
    ensureModelsRegistered();

    // Validate query parameters
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const status = searchParams.get("status");
    const discount_type = searchParams.get("discount_type");
    const search = searchParams.get("search") || undefined;
    // Build filter object
    const filter: any = {};
    if (status && ["active", "inactive", "expired"].includes(status)) {
      filter.status = status;
    }
    if (discount_type && ["percentage", "amount"].includes(discount_type)) {
      filter.discount_type = discount_type;
    }
    // ✅ Search by coupon_code (case-insensitive, partial match)
    if (search) {
      filter.coupon_code = { $regex: new RegExp(search, "i") };
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch coupons with pagination and populate references
    const [coupons, total] = await Promise.all([
      CouponModel.find(filter)
        .populate("applicable_products", "title")
        .populate("applicable_categories", "title")
        .populate("excluded_categories", "title")
        .populate("excluded_brands", "title")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      CouponModel.countDocuments(filter),
    ]);

    const response = {
      coupons,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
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
    const couponData = await validateRequestBody(request, createCouponSchema);

    // Connect to database and ensure models are registered
    await connectToDatabase();
    ensureModelsRegistered();

    // Check if coupon code already exists
    const existingCoupon = await CouponModel.findOne({
      coupon_code: couponData.coupon_code.toUpperCase(),
    });

    if (existingCoupon) {
      throw new BadRequestError("Coupon code already exists");
    }

    // Validate percentage discount
    if (
      couponData.discount_type === "percentage" &&
      couponData.coupon_amount > 100
    ) {
      throw new BadRequestError("Percentage discount cannot exceed 100%");
    }

    // Create coupon using Mongoose model
    const coupon = new CouponModel({
      ...couponData,
      coupon_code: couponData.coupon_code.toUpperCase(),
      expiry_date: new Date(couponData.expiry_date),
      // Set default for applicable_type if not provided
      applicable_type: couponData.applicable_type || "all",
      applicable_products: couponData.applicable_products || [],
      applicable_categories: couponData.applicable_categories || [],
    });
    await coupon.save();

    // Populate references for response
    await coupon.populate([
      { path: "applicable_products", select: "title" },
      { path: "applicable_categories", select: "title" },
      { path: "excluded_categories", select: "title" },
      { path: "excluded_brands", select: "title" },
    ]);

    return createSuccessResponse(coupon.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
