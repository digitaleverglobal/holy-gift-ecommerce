import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { OrderLimiterSettingsModel } from "@/features/admin/order-limit/schema/orderLimitSchema";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// GET - Fetch order limiter settings
export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return default disabled settings if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({
        enable_order_limiter: false,
        time_limit_minutes: 60,
        maximum_orders: 1,
        check_by_device_id: true,
        check_by_ip_address: false,
        check_by_phone_number: false,
        enable_success_rate_blocking: false,
        minimum_success_rate: 50,
        success_rate_failure_message:
          "Your order cannot be processed due to security concerns. Please contact customer support.",
        custom_message:
          "You are allowed to place maximum {max_orders} order(s) within {block_time} hours. Please try again later.",
      });
    }

    // Connect to database
    await connectToDatabase();

    // Find existing settings or return default values
    let settings = await OrderLimiterSettingsModel.findOne().lean();

    if (!settings) {
      // Create default settings if none exist
      settings = await OrderLimiterSettingsModel.create({
        enable_order_limiter: false,
        time_limit_minutes: 60,
        maximum_orders: 1,
        check_by_device_id: true,
        check_by_ip_address: false,
        check_by_phone_number: false,
        enable_success_rate_blocking: false,
        minimum_success_rate: 50,
        success_rate_failure_message:
          "Your order cannot be processed due to security concerns. Please contact customer support.",
        custom_message:
          "You are allowed to place maximum {max_orders} order(s) within {block_time} hours. Please try again later.",
      });
    }

    return createSuccessResponse(settings);
  } catch (error) {
    console.error("Error fetching order limiter settings:", error);
    return handleApiError(error);
  }
}

// PUT - Update order limiter settings
export async function PUT(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Parse request body
    const body = await request.json();

    // Validate required fields
    const {
      enable_order_limiter,
      time_limit_minutes,
      maximum_orders,
      check_by_device_id,
      check_by_ip_address,
      check_by_phone_number,
      enable_success_rate_blocking,
      minimum_success_rate,
      success_rate_failure_message,
      custom_message,
    } = body;

    // Validation
    if (typeof enable_order_limiter !== "boolean") {
      return NextResponse.json(
        { success: false, message: "Enable order limiter must be a boolean" },
        { status: 400 }
      );
    }

    if (
      time_limit_minutes &&
      (typeof time_limit_minutes !== "number" || time_limit_minutes < 1)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Time limit must be a number greater than 0",
        },
        { status: 400 }
      );
    }

    if (
      maximum_orders &&
      (typeof maximum_orders !== "number" || maximum_orders < 1)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Maximum orders must be a number greater than 0",
        },
        { status: 400 }
      );
    }

    if (
      minimum_success_rate !== undefined &&
      (typeof minimum_success_rate !== "number" ||
        minimum_success_rate < 0 ||
        minimum_success_rate > 100)
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Minimum success rate must be between 0 and 100",
        },
        { status: 400 }
      );
    }

    if (custom_message && custom_message.length > 500) {
      return NextResponse.json(
        {
          success: false,
          message: "Custom message cannot exceed 500 characters",
        },
        { status: 400 }
      );
    }

    if (
      success_rate_failure_message &&
      success_rate_failure_message.length > 500
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Success rate failure message cannot exceed 500 characters",
        },
        { status: 400 }
      );
    }

    // Update or create settings
    const settings = await OrderLimiterSettingsModel.findOneAndUpdate(
      {}, // Find any existing settings
      {
        enable_order_limiter,
        time_limit_minutes: time_limit_minutes || 60,
        maximum_orders: maximum_orders || 1,
        check_by_device_id: check_by_device_id || false,
        check_by_ip_address: check_by_ip_address || false,
        check_by_phone_number: check_by_phone_number || false,
        enable_success_rate_blocking: enable_success_rate_blocking || false,
        minimum_success_rate: minimum_success_rate || 50,
        success_rate_failure_message:
          success_rate_failure_message ||
          "Your order cannot be processed due to security concerns. Please contact customer support.",
        custom_message:
          custom_message ||
          "You are allowed to place maximum {max_orders} order(s) within {block_time} hours. Please try again later.",
      },
      {
        new: true,
        upsert: true, // Create if doesn't exist
        runValidators: true,
      }
    );

    return createSuccessResponse({
      message: "Order limiter settings updated successfully",
      settings,
    });
  } catch (error) {
    console.error("Error updating order limiter settings:", error);
    return handleApiError(error);
  }
}
