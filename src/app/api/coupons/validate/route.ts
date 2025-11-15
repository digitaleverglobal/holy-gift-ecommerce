import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { CouponModel } from "@/features/admin/coupons/schema/coupon.schema";
import { z } from "zod";

const validateCouponSchema = z.object({
  coupon_code: z.string().min(1, "Coupon code is required"),
  order_total: z.number().min(0, "Order total must be non-negative"),
});

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const validation = validateCouponSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Invalid input",
            details: validation.error.format(),
          },
        },
        { status: 400 }
      );
    }

    const { coupon_code, order_total } = validation.data;

    // Find the coupon by code (case insensitive)
    const coupon = await CouponModel.findOne({
      coupon_code: coupon_code.toUpperCase().trim(),
    });

    if (!coupon) {
      return NextResponse.json({
        success: false,
        valid: false,
        message: "Invalid coupon code",
      });
    }

    // Check if coupon is expired
    const now = new Date();
    if (coupon.expiry_date < now) {
      return NextResponse.json({
        success: false,
        valid: false,
        message: "This coupon has expired",
      });
    }

    // Check if coupon usage limit is reached
    if (coupon.used_count >= coupon.maximum_use) {
      return NextResponse.json({
        success: false,
        valid: false,
        message: "This coupon has reached its maximum usage limit",
      });
    }

    // Check coupon status
    if (coupon.status !== "active") {
      return NextResponse.json({
        success: false,
        valid: false,
        message: "This coupon is not currently active",
      });
    }

    // Calculate discount amount
    let discount_amount = 0;
    if (coupon.discount_type === "percentage") {
      discount_amount = (order_total * coupon.coupon_amount) / 100;
    } else if (coupon.discount_type === "amount") {
      discount_amount = Math.min(coupon.coupon_amount, order_total);
    }

    // Ensure discount doesn't exceed order total
    discount_amount = Math.min(discount_amount, order_total);

    // Round to 2 decimal places
    discount_amount = Math.round(discount_amount * 100) / 100;

    return NextResponse.json({
      success: true,
      valid: true,
      message: "Coupon applied successfully",
      coupon: {
        _id: coupon._id,
        coupon_code: coupon.coupon_code,
        description: coupon.description,
        discount_type: coupon.discount_type,
        coupon_amount: coupon.coupon_amount,
        discount_amount: discount_amount,
        expiry_date: coupon.expiry_date,
        remaining_uses: coupon.maximum_use - coupon.used_count,
      },
    });
  } catch (error: any) {
    console.error("Error validating coupon:", error);
    return NextResponse.json(
      {
        success: false,
        error: {
          message: "Failed to validate coupon",
          details: error.message,
        },
      },
      { status: 500 }
    );
  }
}
