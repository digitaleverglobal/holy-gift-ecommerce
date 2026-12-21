import { NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError, createSuccessResponse } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { connectToDatabase } from "@/database/db";
import { SystemSettingsModel } from "@/features/admin/ip-mobile-blocked/schema/systemSettings.schema";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const updateSchema = z.object({
  mobile: z.boolean(),
  tablet: z.boolean(),
});

async function requireManager() {
  const session = await getServerAuthSession();
  if (!session?.user?._id) {
    throw new AuthorizationError("Unauthorized");
  }
  const check = await checkUserPermission(
    session.user._id,
    PERMISSIONS.OTHERS.IP_MOBILE_BLOCKED,
  );
  if (!check.hasPermission) {
    throw new AuthorizationError("You do not have permission to change device restrictions");
  }
  return session;
}

function toPayload(settings: any) {
  return {
    mobile: settings.blocked_devices?.mobile !== false,
    tablet: settings.blocked_devices?.tablet !== false,
    updatedAt: settings.updatedAt?.toISOString?.() ?? null,
  };
}

// GET /api/admin/system-settings/device-restrictions
// Returns which device types are blocked from the admin login.
export async function GET() {
  try {
    await requireManager();
    await connectToDatabase();
    const settings = await SystemSettingsModel.getCurrentSettings();
    return createSuccessResponse(toPayload(settings));
  } catch (error) {
    return handleApiError(error);
  }
}

// PUT /api/admin/system-settings/device-restrictions
// Body: { mobile: boolean, tablet: boolean } - true means blocked.
export async function PUT(request: NextRequest) {
  try {
    const session = await requireManager();
    const body = await validateRequestBody(request, updateSchema);
    await connectToDatabase();

    const settings = await SystemSettingsModel.getCurrentSettings();
    settings.blocked_devices = { mobile: body.mobile, tablet: body.tablet };
    settings.updatedBy = session.user._id;
    await settings.save();

    return createSuccessResponse(toPayload(settings));
  } catch (error) {
    return handleApiError(error);
  }
}
