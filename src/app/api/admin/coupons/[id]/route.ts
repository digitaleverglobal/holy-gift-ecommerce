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
import { ensureModelsRegistered } from "@/database/models";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database and ensure models are registered
    await connectToDatabase();
    ensureModelsRegistered();

    // Find coupon by ID and populate references
    const coupon = await CouponModel.findById(params.id)
      .populate("applicable_products", "title")
      .populate("applicable_categories", "title")
      .populate("excluded_categories", "title")
      .populate("excluded_brands", "title")
      .lean();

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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Validate request body
    const updateData = await validateRequestBody(request, updateCouponSchema);

    // Connect to database and ensure models are registered
    await connectToDatabase();
    ensureModelsRegistered();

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

    // Populate references for response
    await coupon.populate([
      { path: "applicable_products", select: "title" },
      { path: "applicable_categories", select: "title" },
      { path: "excluded_categories", select: "title" },
      { path: "excluded_brands", select: "title" },
    ]);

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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database and ensure models are registered
    await connectToDatabase();
    ensureModelsRegistered();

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
