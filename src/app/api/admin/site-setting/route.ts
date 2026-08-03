import { NextRequest, NextResponse } from "next/server";
import SiteConfig from "@/features/admin/SiteSettings/schema/SiteSettings";
import { connectToDatabase } from "@/database/db";
import { siteSettingsSchema } from "@/features/admin/SiteSettings/lib/validations/siteSettings";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET() {
  try {
    await connectToDatabase();

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json({
        success: true,
        data: [],
      });
    }

    let config = await SiteConfig.findOne({});

    // If no config exists, create a default one
    if (!config) {
      config = new SiteConfig({});
      await config.save();
    }

    return NextResponse.json({
      success: true,
      data: config,
    });
  } catch (error) {
    console.error("Error fetching site config:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch site configuration" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json({
        success: true,
        data: [],
      });
    }

    const body = await request.json();
    const validatedData = siteSettingsSchema.parse(body);

    console.log("Validated Data:", validatedData);

    // Find existing config or create new one
    let config = await SiteConfig.findOne({});

    if (config) {
      // Update existing config
      Object.assign(config, validatedData);
      await config.save();
    } else {
      // Create new config
      config = new SiteConfig(validatedData);
      await config.save();
    }

    return NextResponse.json({
      success: true,
      data: config,
      message: "Site configuration updated successfully",
    });
  } catch (error) {
    console.error("Error updating site config:", error);

    if (error instanceof Error && "errors" in error) {
      return NextResponse.json(
        { success: false, error: "Validation failed", details: error.errors },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Failed to update site configuration" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  return POST(request); // Reuse POST logic for PUT
}

export async function DELETE() {
  try {
    await connectToDatabase();

    await SiteConfig.deleteMany({});

    return NextResponse.json({
      success: true,
      message: "Site configuration reset successfully",
    });
  } catch (error) {
    console.error("Error resetting site config:", error);
    return NextResponse.json(
      { success: false, error: "Failed to reset site configuration" },
      { status: 500 }
    );
  }
}
