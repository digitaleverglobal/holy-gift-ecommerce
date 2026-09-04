import assert from "node:assert/strict";
import {
  calculateDurationTotals,
  configuredMinutes,
  enumerateDays,
  getDayKey,
  getWeekday,
  timeMinutes,
} from "../src/features/admin/hr/lib/time.ts";
assert.equal(
  getDayKey(new Date("2026-09-03T18:30:00.000Z"), "Asia/Dhaka"),
  "2026-09-04",
);
assert.equal(getWeekday("2026-09-04", "Asia/Dhaka"), 5);
assert.deepEqual(enumerateDays("2026-09-01", "2026-09-03"), [
  "2026-09-01",
  "2026-09-02",
  "2026-09-03",
]);
assert.equal(configuredMinutes("09:30"), 570);
assert.equal(
  timeMinutes(new Date("2026-09-04T03:30:00.000Z"), "Asia/Dhaka"),
  570,
);
assert.deepEqual(
  calculateDurationTotals(
    new Date("2026-09-04T03:00:00.000Z"),
    new Date("2026-09-04T12:00:00.000Z"),
    [
      {
        break_type: "break",
        start_time: "2026-09-04T06:00:00.000Z",
        end_time: "2026-09-04T06:30:00.000Z",
      },
      {
        break_type: "idle",
        start_time: "2026-09-04T08:00:00.000Z",
        end_time: "2026-09-04T08:15:00.000Z",
      },
    ],
  ),
  { workMinutes: 495, breakMinutes: 30, idleMinutes: 15 },
);
console.log("Attendance domain verification passed");
