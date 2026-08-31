import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { OrderFormSettingsModel } from "@/features/admin/order-form-settings/schema/orderFormSettingsSchema";
import { orderFormSettingsSchema } from "@/features/admin/order-form-settings/validation/orderFormSettingsValidation";
import { ZodError } from "zod";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

/**
 * GET /api/admin/order-form-settings
 * Fetch current order form settings
 */
export async function GET(request: NextRequest) {
  try {
    // const session = await getServerAuthSession();

    // if (!session?.user || session.user.role !== "admin") {
    //   return NextResponse.json(
    //     { success: false, message: "Unauthorized access" },
    //     { status: 401 },
    //   );
    // }

    await connectToDatabase();

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json({
        success: true,
        data: [],
      });
    }

    let settings = await OrderFormSettingsModel.findOne();

    // If no settings exist, create default settings
    if (!settings) {
      settings = await OrderFormSettingsModel.create({
        show_district: true,
        district_required: true,
        show_thana: true,
        thana_required: true,
        show_email: false,
        email_required: false,
      });
    }

    return NextResponse.json({
      success: true,
      data: settings,
      message: "Order form settings fetched successfully",
    });
  } catch (error: any) {
    console.error("Error fetching order form settings:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Failed to fetch order form settings",
      },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/admin/order-form-settings
 * Update order form settings
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json({
        success: true,
        data: [],
      });
    }

    const body = await request.json();

    // Validate request body
    const validatedData = orderFormSettingsSchema.parse(body);

    await connectToDatabase();

    // Try to find existing settings
    let settings = await OrderFormSettingsModel.findOne();

    if (settings) {
      // Update existing settings
      Object.assign(settings, validatedData);
      await settings.save();
    } else {
      // Create new settings
      settings = await OrderFormSettingsModel.create(validatedData);
    }

    return NextResponse.json({
      success: true,
      data: {
        message: "Order form settings updated successfully",
        settings,
      },
    });
  } catch (error: any) {
    console.error("Error updating order form settings:", error);

    if (error instanceof ZodError) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed",
          errors: error.issues,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        success: false,
        message: error.message || "Failed to update order form settings",
      },
      { status: 500 },
    );
  }
}
