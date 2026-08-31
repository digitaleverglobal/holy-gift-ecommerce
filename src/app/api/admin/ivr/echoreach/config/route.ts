import type { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { EchoReachSettingsModel } from "@/features/admin/ivr/schema/echoReachSettings.schema";
import { IVRSettingsModel } from "@/features/admin/ivr/schema/ivrSettings.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

/**
 * GET /api/admin/ivr/echoreach/config
 * Fetch current EchoReach IVR configuration (password masked)
 */
export async function GET(_request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return Response.json({
        success: true,
        data: {
          enabled: false,
          email: "",
          password: "",
          vid: "",
          wait_sec: 0,
          global_voice_id: null,
          global_voice_title: "",
          global_voice_file_url: "",
        },
      });
    }

    await connectToDatabase();
    const settings = await EchoReachSettingsModel.getCurrentSettings();

    const safeSettings = {
      enabled: settings.enabled,
      email: settings.email,
      password: settings.password ? "••••••••" : "",
      vid: settings.vid,
      wait_sec: settings.wait_sec,
      global_voice_id: settings.global_voice_id,
      global_voice_title: settings.global_voice_title,
      global_voice_file_url: settings.global_voice_file_url,
    };

    return Response.json({ success: true, data: safeSettings });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/admin/ivr/echoreach/config
 * Update EchoReach IVR configuration.
 * Enabling EchoReach automatically disables the legacy IVR.
 */
export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return Response.json({
        success: true,
        message: "Safe mode is active - configuration changes are disabled",
      });
    }

    await connectToDatabase();

    const body = await request.json();
    const {
      enabled,
      email,
      password,
      vid,
      wait_sec,
      global_voice_id,
      global_voice_title,
      global_voice_file_url,
    } = body;

    const settings = await EchoReachSettingsModel.getCurrentSettings();

    const updateData: Record<string, unknown> = {
      updatedBy: session.user._id,
    };

    if (typeof enabled === "boolean") updateData.enabled = enabled;
    if (email !== undefined) updateData.email = email;
    // Only update password if a real value is provided (not the masked placeholder)
    if (password !== undefined && password !== "••••••••") {
      updateData.password = password;
      // Invalidate token when credentials change
      updateData.token = null;
      updateData.token_expires_at = null;
    }
    if (vid !== undefined) updateData.vid = vid;
    if (wait_sec !== undefined) updateData.wait_sec = Number(wait_sec);
    if (global_voice_id !== undefined) updateData.global_voice_id = global_voice_id;
    if (global_voice_title !== undefined) updateData.global_voice_title = global_voice_title;
    if (global_voice_file_url !== undefined) updateData.global_voice_file_url = global_voice_file_url;

    await EchoReachSettingsModel.findByIdAndUpdate(settings._id, updateData);

    // If enabling EchoReach, disable legacy IVR to enforce mutual exclusivity
    if (enabled === true) {
      const legacySettings = await IVRSettingsModel.getCurrentSettings();
      await IVRSettingsModel.findByIdAndUpdate(legacySettings._id, { enabled: false });
    }

    return Response.json({ success: true, message: "EchoReach IVR configuration saved." });
  } catch (error) {
    return handleApiError(error);
  }
}
