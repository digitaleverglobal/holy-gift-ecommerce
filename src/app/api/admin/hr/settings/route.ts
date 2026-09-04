import type { NextRequest } from "next/server";
import { z } from "zod";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  requireAnyEmployeePermission,
  requireEmployeePermission,
} from "@/features/admin/hr/lib/authorization";
import {
  DEFAULT_HR_SETTINGS,
  HRSettingsModel,
} from "@/features/admin/hr/schema/hrSettings.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

const settingsSchema = z
  .object({
    timezone: z
      .string()
      .trim()
      .min(1)
      .refine((value) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: value });
          return true;
        } catch {
          return false;
        }
      }, "Invalid IANA timezone"),
    max_break_time: z.number().int().min(0).max(240),
    max_breaks_per_day: z.number().int().min(0).max(20),
    min_work_duration: z.number().int().min(0).max(1440),
    idle_threshold_minutes: z.number().int().min(1).max(120),
    enable_idle_detection: z.boolean(),
    heartbeat_interval_seconds: z.number().int().min(15).max(300),
    work_start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    work_end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    working_days: z.array(z.number().int().min(1).max(7)).min(1),
    enable_break_warnings: z.boolean(),
    enable_idle_warnings: z.boolean(),
    warning_threshold_break: z.number().int().min(1).max(100),
    warning_threshold_idle: z.number().int().min(1).max(120),
    late_grace_minutes: z.number().int().min(0).max(240),
    early_leave_grace_minutes: z.number().int().min(0).max(240),
  })
  .refine((value) => value.work_start_time < value.work_end_time, {
    path: ["work_end_time"],
    message:
      "End time must be after start time; overnight shifts are not enabled",
  })
  .refine(
    (value) => value.warning_threshold_idle <= value.idle_threshold_minutes,
    {
      path: ["warning_threshold_idle"],
      message: "Idle warning must occur before automatic idle pause",
    },
  );
async function userId() {
  const auth = await getServerAuthSession();
  const id = auth?.user?._id?.toString();
  if (!id) throw new AuthorizationError("Unauthorized");
  return id;
}

export async function GET() {
  try {
    const id = await userId();
    await requireAnyEmployeePermission(id, [
      PERMISSIONS.HR.OWN_SESSION,
      PERMISSIONS.HR.SETTINGS,
    ]);
    if (await isSafeModeActive())
      return createSuccessResponse(DEFAULT_HR_SETTINGS);
    await connectToDatabase();
    const settings = await HRSettingsModel.getCurrentSettings();
    return createSuccessResponse(settings.toObject());
  } catch (error) {
    return handleApiError(error);
  }
}
export async function PUT(request: NextRequest) {
  try {
    const id = await userId();
    await requireEmployeePermission(id, PERMISSIONS.HR.SETTINGS);
    await connectToDatabase();
    const updates = settingsSchema.partial().parse(await request.json());
    const current = await HRSettingsModel.getCurrentSettings();
    const validated = settingsSchema.parse({
      ...DEFAULT_HR_SETTINGS,
      ...current.toObject(),
      ...updates,
    });
    const settings = await HRSettingsModel.updateSettings(validated);
    return createSuccessResponse(
      settings.toObject(),
      200,
      "Attendance settings updated",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
export const POST = PUT;
