import type { NextRequest } from "next/server";
import { z } from "zod";
import { UAParser } from "ua-parser-js";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import {
  AlreadyExistsError,
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { requireEmployeePermission } from "@/features/admin/hr/lib/authorization";
import {
  addInterval,
  calculateSessionTotals,
  closeOpenInterval,
  EmployeeSessionModel,
} from "@/features/admin/hr/schema/employeeSession.schema";
import { HRSettingsModel } from "@/features/admin/hr/schema/hrSettings.schema";
import {
  reconcileStaleSession,
  serializeCurrentSession,
} from "@/features/admin/hr/lib/attendance";
import { getDayKey } from "@/features/admin/hr/lib/time";
import { getClientInfo } from "@/utils/getClientIp";

const bodySchema = z
  .object({
    action: z.enum([
      "start",
      "end",
      "pause",
      "resume",
      "break_start",
      "break_end",
      "idle",
      "heartbeat",
    ]),
    reason: z.string().trim().max(500).optional(),
  })
  .strict();
async function getContext() {
  const auth = await getServerAuthSession();
  const adminId = auth?.user?._id?.toString();
  if (!adminId) throw new AuthorizationError("Unauthorized");
  await requireEmployeePermission(adminId, PERMISSIONS.HR.OWN_SESSION);
  await connectToDatabase();
  await EmployeeSessionModel.init();
  return { adminId, settings: await HRSettingsModel.getCurrentSettings() };
}

export async function GET() {
  try {
    const { adminId, settings } = await getContext();
    const session = await EmployeeSessionModel.getActiveSession(adminId);
    if (!session) return createSuccessResponse(null);
    await reconcileStaleSession(session, settings);
    if (session.status === "completed" || session.status === "incomplete")
      return createSuccessResponse(null);
    return createSuccessResponse(serializeCurrentSession(session, settings));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { adminId, settings } = await getContext();
    const { action, reason } = bodySchema.parse(await request.json());
    const now = new Date();
    if (action === "start") {
      const { ip, userAgent } = getClientInfo(request);
      const device = new UAParser(userAgent).getDevice();
      try {
        const created = await EmployeeSessionModel.create({
          admin_id: adminId,
          active_lock: adminId,
          day_key: getDayKey(now, settings.timezone),
          timezone: settings.timezone,
          login_time: now,
          logout_time: null,
          last_heartbeat_at: now,
          status: "active",
          ip_address: ip || "unknown",
          user_agent: userAgent || "unknown",
          device_info: {
            type: device.type || "unknown",
            brand: device.vendor,
            model: device.model,
          },
          break_sessions: [],
        });
        return createSuccessResponse(
          serializeCurrentSession(created, settings),
          201,
          "Work session started",
        );
      } catch (error: any) {
        if (error?.code === 11000)
          throw new AlreadyExistsError("You already have an open work session");
        throw error;
      }
    }
    const session = await EmployeeSessionModel.getActiveSession(adminId);
    if (!session) throw new BadRequestError("No open work session was found");
    await reconcileStaleSession(session, settings, now);
    if (session.status === "completed" || session.status === "incomplete")
      throw new BadRequestError(
        "The previous session was closed automatically; start a new session",
      );
    if (action === "heartbeat") {
      if (session.status !== "active")
        throw new BadRequestError("Only an active session accepts heartbeats");
      session.last_heartbeat_at = now;
      await session.save();
      return createSuccessResponse(serializeCurrentSession(session, settings));
    }
    if (action === "pause" || action === "idle") {
      if (session.status !== "active")
        throw new BadRequestError("The session is not currently working");
      addInterval(
        session,
        action === "idle" ? "idle" : "pause",
        action === "idle" ? new Date(session.last_heartbeat_at) : now,
        reason || (action === "idle" ? "Inactive employee" : "Manual pause"),
        action === "idle",
      );
      session.status = "paused";
    } else if (action === "resume") {
      if (session.status !== "paused")
        throw new BadRequestError("The session is not paused");
      closeOpenInterval(session, now);
      session.status = "active";
      session.last_heartbeat_at = now;
    } else if (action === "break_start") {
      if (session.status !== "active")
        throw new BadRequestError(
          "The session must be active before starting a break",
        );
      const todaySessions = await EmployeeSessionModel.find({
        admin_id: adminId,
        day_key: getDayKey(now, settings.timezone),
      })
        .select("break_sessions")
        .lean();
      const count = todaySessions.reduce(
        (sum, item) =>
          sum +
          item.break_sessions.filter((entry) => entry.break_type === "break")
            .length,
        0,
      );
      if (count >= settings.max_breaks_per_day)
        throw new BadRequestError(
          `The daily limit of ${settings.max_breaks_per_day} breaks has been reached`,
        );
      addInterval(session, "break", now, reason || "Break");
      session.status = "on_break";
    } else if (action === "break_end") {
      if (session.status !== "on_break")
        throw new BadRequestError("The session is not on a break");
      closeOpenInterval(session, now);
      session.status = "active";
      session.last_heartbeat_at = now;
    } else if (action === "end") {
      closeOpenInterval(session, now);
      session.logout_time = now;
      session.status = "completed";
      session.active_lock = undefined;
    }
    const totals = calculateSessionTotals(session, now);
    session.total_work_duration = totals.workMinutes;
    session.total_break_duration = totals.breakMinutes;
    session.total_idle_duration = totals.idleMinutes;
    await session.save();
    if (action === "end")
      return createSuccessResponse(
        {
          session_id: session._id.toString(),
          status: session.status,
          current_duration: totals.workMinutes,
        },
        200,
        "Work session ended",
      );
    return createSuccessResponse(
      serializeCurrentSession(session, settings),
      200,
      "Session updated",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
