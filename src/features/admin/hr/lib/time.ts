export interface TimeInterval {
  break_type: "break" | "pause" | "idle";
  start_time: Date | string;
  end_time: Date | string | null;
}
export function getDayKey(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const value = Object.fromEntries(
    parts.map((part) => [part.type, part.value]),
  );
  return `${value.year}-${value.month}-${value.day}`;
}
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
export function intervalMinutes(start: Date, end: Date) {
  return Math.max(
    0,
    Math.round(((end.getTime() - start.getTime()) / 60000) * 100) / 100,
  );
}
export function calculateDurationTotals(
  loginTime: Date,
  logoutTime: Date | null,
  intervals: TimeInterval[],
  at = new Date(),
) {
  let breakMinutes = 0,
    idleMinutes = 0;
  for (const item of intervals) {
    const value = intervalMinutes(
      new Date(item.start_time),
      item.end_time ? new Date(item.end_time) : at,
    );
    if (item.break_type === "idle") idleMinutes += value;
    else breakMinutes += value;
  }
  const elapsed = intervalMinutes(loginTime, logoutTime || at);
  return {
    workMinutes: Math.max(0, elapsed - breakMinutes - idleMinutes),
    breakMinutes,
    idleMinutes,
  };
}
