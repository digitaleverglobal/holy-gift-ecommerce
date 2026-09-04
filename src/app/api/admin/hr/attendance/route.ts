import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { requireEmployeePermission } from "@/features/admin/hr/lib/authorization";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import {
  calculateSessionTotals,
  EmployeeSessionModel,
} from "@/features/admin/hr/schema/employeeSession.schema";
import { HRSettingsModel } from "@/features/admin/hr/schema/hrSettings.schema";
import {
  configuredMinutes,
  enumerateDays,
  getDayKey,
  getWeekday,
  timeMinutes,
} from "@/features/admin/hr/lib/time";
import { reconcileStaleSession } from "@/features/admin/hr/lib/attendance";
import type {
  AttendanceStatus,
  IAttendanceReportData,
  IDailyAttendance,
} from "@/features/admin/hr/types/hr.types";

const querySchema = z.object({
  start_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  end_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  admin_id: z
    .string()
    .regex(/^[a-f\d]{24}$/i)
    .optional(),
  report_type: z.enum(["daily", "weekly", "monthly"]).default("daily"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  export: z.enum(["csv"]).optional(),
  mine: z.enum(["true"]).optional(),
});
function defaults(type: "daily" | "weekly" | "monthly", timezone: string) {
  const today = getDayKey(new Date(), timezone);
  const end = new Date(`${today}T00:00:00Z`);
  const start = new Date(end);
  if (type === "weekly") start.setUTCDate(start.getUTCDate() - 6);
  if (type === "monthly") start.setUTCDate(1);
  return { start: start.toISOString().slice(0, 10), end: today };
}
function statusFor(row: IDailyAttendance, settings: any): AttendanceStatus {
  if (!row.first_login_time) return "absent";
  const worked = row.total_working_minutes;
  if (worked < settings.min_work_duration / 2) return "half_day";
  const late =
    timeMinutes(new Date(row.first_login_time), settings.timezone) >
    configuredMinutes(settings.work_start_time) + settings.late_grace_minutes;
  const early =
    row.last_logout_time &&
    timeMinutes(new Date(row.last_logout_time), settings.timezone) <
      configuredMinutes(settings.work_end_time) -
        settings.early_leave_grace_minutes;
  if (late) return "late";
  if (early) return "early_leave";
  return "present";
}

export async function GET(request: NextRequest) {
  try {
    const auth = await getServerAuthSession();
    const id = auth?.user?._id?.toString();
    if (!id) throw new AuthorizationError("Unauthorized");
    const parsed = querySchema.parse(
      Object.fromEntries(new URL(request.url).searchParams),
    );
    await requireEmployeePermission(
      id,
      parsed.mine ? PERMISSIONS.HR.OWN_SESSION : PERMISSIONS.HR.ATTENDANCE,
    );
    await connectToDatabase();
    const effectiveAdminId = parsed.mine ? id : parsed.admin_id;
    const settings = await HRSettingsModel.getCurrentSettings();
    const range = defaults(parsed.report_type, settings.timezone);
    const start = parsed.start_date || range.start;
    const end = parsed.end_date || range.end;
    const days = enumerateDays(start, end);
    if (days.length > 366)
      throw new BadRequestError("Attendance range cannot exceed 366 days");
    if (start > end)
      throw new BadRequestError("Start date must be before end date");
    const employeeFilter: any = {
      isActive: true,
      role: { $in: ["admin", "superadmin", "masteradmin"] },
    };
    if (effectiveAdminId) employeeFilter._id = effectiveAdminId;
    const employees = await AdminModel.find(employeeFilter)
      .select("name email role image createdAt")
      .sort({ name: 1 })
      .lean();
    const openSessions = await EmployeeSessionModel.find({
      active_lock: { $exists: true },
      ...(effectiveAdminId ? { admin_id: effectiveAdminId } : {}),
    });
    for (const openSession of openSessions) {
      await reconcileStaleSession(openSession, settings);
    }
    const sessions = await EmployeeSessionModel.find({
      ...(effectiveAdminId ? { admin_id: effectiveAdminId } : {}),
      day_key: { $gte: start, $lte: end },
    }).lean();
    const grouped = new Map<string, typeof sessions>();
    for (const session of sessions) {
      const key = `${session.admin_id.toString()}:${session.day_key}`;
      grouped.set(key, [...(grouped.get(key) || []), session]);
    }
    const today = getDayKey(new Date(), settings.timezone);
    const rows: IDailyAttendance[] = [];
    for (const day of days) {
      if (
        !settings.working_days.includes(getWeekday(day, settings.timezone)) ||
        day > today
      )
        continue;
      for (const employee of employees) {
        if (
          employee.createdAt &&
          day < getDayKey(new Date(employee.createdAt), settings.timezone)
        )
          continue;
        const employeeId = String(employee._id);
        const list = grouped.get(`${employeeId}:${day}`) || [];
        let work = 0,
          breaks = 0,
          idle = 0;
        for (const session of list) {
          const totals = calculateSessionTotals(session as any);
          work += totals.workMinutes;
          breaks += totals.breakMinutes;
          idle += totals.idleMinutes;
        }
        const sorted = [...list].sort(
          (a, b) => +new Date(a.login_time) - +new Date(b.login_time),
        );
        const open = list.find((item) =>
          ["active", "paused", "on_break"].includes(item.status),
        );
        const row: IDailyAttendance = {
          employee: {
            _id: employeeId,
            name: employee.name || "Unnamed employee",
            email: employee.email,
            role: employee.role,
            image: employee.image,
          },
          date: day,
          first_login_time: sorted[0]?.login_time?.toISOString() || null,
          last_logout_time:
            [...sorted]
              .reverse()
              .find((item) => item.logout_time)
              ?.logout_time?.toISOString() || null,
          total_working_minutes: Math.round(work),
          total_break_minutes: Math.round(breaks),
          total_idle_minutes: Math.round(idle),
          total_sessions: list.length,
          status: "absent",
          is_currently_active: Boolean(open),
          current_session_status: open ? (open.status as any) : null,
        };
        row.status = statusFor(row, settings);
        rows.push(row);
      }
    }
    rows.sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        a.employee.name.localeCompare(b.employee.name),
    );
    if (parsed.export === "csv") {
      const escape = (value: unknown) =>
        `"${String(value ?? "").replaceAll('"', '""')}"`;
      const header = [
        "Date",
        "Employee",
        "Email",
        "Status",
        "First login",
        "Last logout",
        "Work minutes",
        "Break minutes",
        "Idle minutes",
        "Sessions",
      ];
      const csv = [
        header,
        ...rows.map((row) => [
          row.date,
          row.employee.name,
          row.employee.email,
          row.status,
          row.first_login_time || "",
          row.last_logout_time || "",
          row.total_working_minutes,
          row.total_break_minutes,
          row.total_idle_minutes,
          row.total_sessions,
        ]),
      ]
        .map((line) => line.map(escape).join(","))
        .join("\r\n");
      return new NextResponse(`\uFEFF${csv}`, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="attendance-${start}-${end}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }
    const startIndex = (parsed.page - 1) * parsed.limit;
    const pageRows = rows.slice(startIndex, startIndex + parsed.limit);
    const present = rows.filter((row) => row.status !== "absent");
    const data: IAttendanceReportData = {
      data: pageRows,
      employees: employees.map((item) => ({
        _id: String(item._id),
        name: item.name || "Unnamed employee",
        email: item.email,
      })),
      pagination: {
        page: parsed.page,
        limit: parsed.limit,
        total: rows.length,
        totalPages: Math.ceil(rows.length / parsed.limit),
      },
      filters: {
        start_date: start,
        end_date: end,
        admin_id: effectiveAdminId || null,
        report_type: parsed.report_type,
      },
      summary: {
        total_employees: employees.length,
        total_present: present.length,
        total_absent: rows.filter((row) => row.status === "absent").length,
        total_late: rows.filter((row) => row.status === "late").length,
        average_working_minutes: present.length
          ? Math.round(
              present.reduce((sum, row) => sum + row.total_working_minutes, 0) /
                present.length,
            )
          : 0,
      },
    };
    return createSuccessResponse(data);
  } catch (error) {
    return handleApiError(error);
  }
}
