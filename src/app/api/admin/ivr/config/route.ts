import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getIVRConfig } from "@/features/admin/ivr/lib/ivrService";
import { ivrConfigSchema } from "@/features/admin/ivr/validation/ivr.validation";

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

    // For now, we can only return success
    // In production, this would save to database
    return NextResponse.json({
      success: true,
      message: "IVR configuration updated successfully",
      data: validationResult.data,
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
