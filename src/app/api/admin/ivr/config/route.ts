import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getIVRConfig } from "@/features/admin/ivr/lib/ivrService";
import { ivrConfigSchema } from "@/features/admin/ivr/validation/ivr.validation";
import { IVRSettingsModel } from "@/features/admin/ivr/schema/ivrSettings.schema";

/**
 * GET /api/admin/ivr/config
 * Get IVR configuration
 */
export async function GET() {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const config = await getIVRConfig();

    // Mask API key for security
    const maskedConfig = {
      ...config,
      api_key: config.api_key
        ? `${config.api_key.substring(0, 4)}${"*".repeat(
            Math.min(config.api_key.length - 8, 8)
          )}${config.api_key.slice(-4)}`
        : "",
    };

    return NextResponse.json({
      success: true,
      data: maskedConfig,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to fetch IVR configuration",
        },
      },
      { status: error instanceof AuthorizationError ? 403 : 500 }
    );
  }
}

/**
 * PUT /api/admin/ivr/config
 * Update IVR configuration
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const body = await request.json();
    const validationResult = ivrConfigSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Invalid configuration",
            details: validationResult.error.issues,
          },
        },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Get current settings or create new one
    let settings = await IVRSettingsModel.findOne().sort({ updatedAt: -1 });

    if (settings) {
      // Update existing settings
      settings.enabled = validationResult.data.enabled;
      settings.api_key = validationResult.data.api_key;
      settings.sender_number = validationResult.data.sender_number;
      settings.default_language = validationResult.data.default_language;
      settings.confirm_text_bn = validationResult.data.confirm_text_bn;
      settings.confirm_text_en = validationResult.data.confirm_text_en;
      settings.cancel_text_bn = validationResult.data.cancel_text_bn || "";
      settings.cancel_text_en = validationResult.data.cancel_text_en || "";
      settings.updatedBy = session.user.id;
      await settings.save();
    } else {
      // Create new settings
      settings = await IVRSettingsModel.create({
        ...validationResult.data,
        updatedBy: session.user.id,
      });
    }

    // Mask API key for response
    const maskedConfig = {
      ...validationResult.data,
      api_key: validationResult.data.api_key
        ? `${validationResult.data.api_key.substring(0, 4)}${"*".repeat(
            Math.min(validationResult.data.api_key.length - 8, 8)
          )}${validationResult.data.api_key.slice(-4)}`
        : "",
    };

    return NextResponse.json({
      success: true,
      message: "IVR configuration updated successfully",
      data: maskedConfig,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to update IVR configuration",
        },
      },
      { status: error instanceof AuthorizationError ? 403 : 500 }
    );
  }
}
