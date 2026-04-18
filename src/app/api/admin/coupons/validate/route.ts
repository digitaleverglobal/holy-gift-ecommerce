import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { validateCouponSchema } from "@/features/admin/coupons/validation/coupon.validation";
import { CouponModel } from "@/features/admin/coupons/schema/coupon.schema";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";

export async function POST(request: NextRequest) {
  try {
    // Note: No authentication required - this is a public endpoint for customers
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    // Validate request body
    const { coupon_code, items, order_total } = await validateRequestBody(
      request,
      validateCouponSchema
    );

    // Connect to database
    await connectToDatabase();

    // Find coupon by code
    const coupon = await CouponModel.findOne({
      coupon_code: coupon_code.toUpperCase(),
    });

    if (!coupon) {
      throw new BadRequestError("Invalid coupon code");
    }

    // Check if coupon is active
    if (coupon.status !== "active") {
      throw new BadRequestError("Coupon is not active");
    }

    // Check if coupon is expired
    if (coupon.expiry_date < new Date()) {
      throw new BadRequestError("Coupon has expired");
    }

    // Check if coupon usage limit is reached
    if (coupon.used_count >= coupon.maximum_use) {
      throw new BadRequestError("Coupon usage limit reached");
    }

    // Calculate discount amount
    let discount_amount = 0;
    const order_amount = order_total || 0;
    if (order_amount) {
      if (coupon.discount_type === "percentage") {
        discount_amount = (order_amount * coupon.coupon_amount) / 100;
      } else {
        discount_amount = Math.min(coupon.coupon_amount, order_amount);
      }
    }

    // Additional business logic for customer validation
    // Check minimum order amount if required (can be added to schema later)
    // Check user-specific usage limits (can be added later)
    // Check product category restrictions (can be added later)

    return createSuccessResponse({
      valid: true,
      message: "Coupon is valid",
      coupon: {
        id: coupon._id,
        coupon_code: coupon.coupon_code,
        discount_type: coupon.discount_type,
        coupon_amount: coupon.coupon_amount,
        discount_amount,
        // Additional fields for frontend display
        description: coupon.description,
        expiry_date: coupon.expiry_date,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
