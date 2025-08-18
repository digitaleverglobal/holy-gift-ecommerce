import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateCouponSchema } from "@/features/admin/coupons/validation/coupon.validation";
import { CouponModel } from "@/features/admin/coupons/schema/coupon.schema";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Find coupon by ID
    const coupon = await CouponModel.findById(params.id).lean();

    if (!coupon) {
      throw new NotFoundError("Coupon not found");
    }

    return createSuccessResponse(coupon);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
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
        throw new BadRequestError(
          "Coupon code already exists. Please use a different code."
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
      throw new BadRequestError("Percentage discount cannot exceed 100%");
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
      throw new NotFoundError("Coupon not found");
    }

    return createSuccessResponse(coupon.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Delete coupon
    const coupon = await CouponModel.findByIdAndDelete(params.id);

    if (!coupon) {
      throw new NotFoundError("Coupon not found");
    }

    return createSuccessResponse({ message: "Coupon deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
