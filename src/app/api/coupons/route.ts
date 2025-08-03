import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createCouponSchema,
  paginationSchema,
} from "@/features/admin/coupon/validation/coupon.validation";
import { CouponModel } from "@/features/admin/coupon/schema/coupon.schema";
import { StatusCodes } from "http-status-codes";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);

    // Check if user has either admin or superadmin role
    if (!["admin", "superadmin"].includes(user.role)) {
      return createSuccessResponse(
        { message: "Access denied. Admin or SuperAdmin role required." },
        StatusCodes.FORBIDDEN
      );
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
    const status = searchParams.get("status");
    const discount_type = searchParams.get("discount_type");

    // Build filter object
    const filter: any = {};
    if (status && ["active", "inactive", "expired"].includes(status)) {
      filter.status = status;
    }
    if (discount_type && ["percentage", "amount"].includes(discount_type)) {
      filter.discount_type = discount_type;
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch coupons with pagination
    const [coupons, total] = await Promise.all([
      CouponModel.find(filter).sort(sortObj).skip(skip).limit(limit).lean(),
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
    const user = await authenticateRequest(request);

    // Check if user has either admin or superadmin role
    if (!["admin", "superadmin"].includes(user.role)) {
      return createSuccessResponse(
        { message: "Access denied. Admin or SuperAdmin role required." },
        StatusCodes.FORBIDDEN
      );
    }

    // Validate request body
    const couponData = await validateRequestBody(request, createCouponSchema);

    // Connect to database
    await connectToDatabase();

    // Check if coupon code already exists
    const existingCoupon = await CouponModel.findOne({
      coupon_code: couponData.coupon_code.toUpperCase(),
    });

    if (existingCoupon) {
      return createSuccessResponse(
        { message: "Coupon code already exists" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Validate percentage discount
    if (
      couponData.discount_type === "percentage" &&
      couponData.coupon_amount > 100
    ) {
      return createSuccessResponse(
        { message: "Percentage discount cannot exceed 100%" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Create coupon using Mongoose model
    const coupon = new CouponModel({
      ...couponData,
      coupon_code: couponData.coupon_code.toUpperCase(),
      expiry_date: new Date(couponData.expiry_date),
    });
    await coupon.save();

    return createSuccessResponse(coupon.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
