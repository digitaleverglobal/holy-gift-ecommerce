import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { SystemSettingsModel } from "@/features/admin/ip-mobile-blocked/schema/systemSettings.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

/**
 * GET /api/admin/system-settings/mobile-login-status
 * Lightweight endpoint to check if mobile login is enabled
 * Used by middleware and login validation
 */
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    // Safe mode check - return default enabled if active
    if (await isSafeModeActive()) {
      return NextResponse.json({
        success: true,
        mobile_login_enabled: true,
      });
    }

    // Get current settings
    const settings = await SystemSettingsModel.getCurrentSettings();

    return NextResponse.json({
      success: true,
      mobile_login_enabled: settings.mobile_login_enabled,
    });
  } catch (error) {
    // If settings don't exist or there's an error, default to enabled (safe default)
    return NextResponse.json({
      success: true,
      mobile_login_enabled: true,
    });
  }
}
