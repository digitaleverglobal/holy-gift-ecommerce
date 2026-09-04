import type { EmployeeSessionDocument } from "../schema/employeeSession.schema";
import {
  addInterval,
  calculateSessionTotals,
} from "../schema/employeeSession.schema";
import type { ICurrentSessionData, IHRSettings } from "../types/hr.types";
import { getDayKey } from "./time";
export function getWeekday(dayKey: string, timezone: string) {
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    weekday: "short",
  }).format(new Date(`${dayKey}T12:00:00Z`));
  return (
    { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 } as Record<
      string,
      number
    >
  )[weekday];
}
export function enumerateDays(start: string, end: string) {
  const values: string[] = [];
  const cursor = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (cursor <= last) {
    values.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return values;
}
export function timeMinutes(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return Number(values.hour) * 60 + Number(values.minute);
}
export function configuredMinutes(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return hours * 60 + minutes;
}
export async function reconcileStaleSession(
  session: EmployeeSessionDocument,
  settings: IHRSettings,
  now = new Date(),
) {
  const staleAfter =
    Math.max(
      settings.idle_threshold_minutes * 60,
      settings.heartbeat_interval_seconds * 3,
    ) * 1000;
  if (getDayKey(now, settings.timezone) !== session.day_key) {
    const endedAt = new Date(
      Math.min(
        now.getTime(),
        new Date(session.last_heartbeat_at).getTime() + staleAfter,
      ),
    );
    const open = session.break_sessions.find((item) => !item.end_time);
    if (open) {
      open.end_time = endedAt;
      open.duration = Math.max(
        0,
        (endedAt.getTime() - new Date(open.start_time).getTime()) / 60000,
      );
    }
    session.logout_time = endedAt;
    session.status = "incomplete";
    session.active_lock = undefined;
    const totals = calculateSessionTotals(session, endedAt);
    session.total_work_duration = totals.workMinutes;
    session.total_break_duration = totals.breakMinutes;
    session.total_idle_duration = totals.idleMinutes;
    await session.save();
    return session;
  }
  if (
    session.status !== "active" ||
    now.getTime() - new Date(session.last_heartbeat_at).getTime() <= staleAfter
  )
    return session;
  addInterval(
    session,
    "idle",
    new Date(session.last_heartbeat_at),
    "Automatically paused after activity stopped",
    true,
  );
  session.status = "paused";
  await session.save();
  return session;
}
export function serializeCurrentSession(
  session: EmployeeSessionDocument,
  settings: IHRSettings,
  now = new Date(),
): ICurrentSessionData {
  const totals = calculateSessionTotals(session, now);
  const open = session.break_sessions.find((item) => !item.end_time);
  const currentBreak = open
    ? Math.max(0, (now.getTime() - new Date(open.start_time).getTime()) / 60000)
    : 0;
  return {
    session_id: session._id.toString(),
    status: session.status as ICurrentSessionData["status"],
    login_time: session.login_time.toISOString(),
    last_heartbeat_at: session.last_heartbeat_at.toISOString(),
    current_work_duration: totals.workMinutes,
    current_break_duration: currentBreak,
    total_break_duration: totals.breakMinutes,
    total_idle_duration: totals.idleMinutes,
    is_on_break: session.status === "on_break",
    current_interval_type: open?.break_type || null,
    break_start_time: open?.start_time
      ? new Date(open.start_time).toISOString()
      : null,
    remaining_break_time:
      session.status === "on_break"
        ? Math.max(0, settings.max_break_time - currentBreak)
        : 0,
  };
}
