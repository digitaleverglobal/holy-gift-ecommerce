import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateCouponSchema } from "@/features/admin/coupon/validation/coupon.validation";
import { CouponModel } from "@/features/admin/coupon/schema/coupon.schema";
import { StatusCodes } from "http-status-codes";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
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

    // Find coupon by ID
    const coupon = await CouponModel.findById(params.id).lean();

    if (!coupon) {
      return createSuccessResponse(
        { message: "Coupon not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(coupon);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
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
    const updateData = await validateRequestBody(request, updateCouponSchema);

    // Connect to database
    await connectToDatabase();

    // If coupon_code is being updated, check if it already exists
    if (updateData.coupon_code) {
      const existingCoupon = await CouponModel.findOne({
        coupon_code: updateData.coupon_code.toUpperCase(),
        _id: { $ne: params.id }, // Exclude current coupon
      });

      if (existingCoupon) {
        return createSuccessResponse(
          { message: "Coupon code already exists" },
          StatusCodes.BAD_REQUEST
        );
      }

      updateData.coupon_code = updateData.coupon_code.toUpperCase();
    }

    // Validate percentage discount
    if (
      updateData.discount_type === "percentage" &&
      updateData.coupon_amount &&
      updateData.coupon_amount > 100
    ) {
      return createSuccessResponse(
        { message: "Percentage discount cannot exceed 100%" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Convert expiry_date string to Date if provided
    if (updateData.expiry_date) {
      updateData.expiry_date = new Date(updateData.expiry_date) as any;
    }

    // Update coupon
    const coupon = await CouponModel.findByIdAndUpdate(params.id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!coupon) {
      return createSuccessResponse(
        { message: "Coupon not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(coupon.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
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

    // Delete coupon
    const coupon = await CouponModel.findByIdAndDelete(params.id);

    if (!coupon) {
      return createSuccessResponse(
        { message: "Coupon not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse({ message: "Coupon deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
