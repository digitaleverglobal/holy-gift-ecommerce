import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPerformanceExportRows } from "./performanceExport";
import type { EmployeePerformance } from "../types/employee-performance.types";

const statuses = [
  { slug: "completed", label: "Completed", bgColor: "", textColor: "" },
  { slug: "returned", label: "Returned", bgColor: "", textColor: "" },
  { slug: "pending", label: "Pending", bgColor: "", textColor: "" },
];
const actsAs = (slug: string) => slug;

const employee = (
  name: string,
  breakdown: Record<string, { count: number; amount: number }>,
  extra: Partial<EmployeePerformance>,
) =>
  ({
    _id: name,
    employee: { _id: name, name, email: `${name}@x.co`, role: "admin" },
    statusCounts: breakdown,
    totalAssigned: Object.values(breakdown).reduce((s, t) => s + t.count, 0),
    totalOrderAmount: Object.values(breakdown).reduce((s, t) => s + t.amount, 0),
    ...extra,
  }) as EmployeePerformance;

test("one row per employee with every status, count and amount", () => {
  const [row] = buildPerformanceExportRows(
    [
      employee(
        "Rina",
        { completed: { count: 3, amount: 3000 }, returned: { count: 1, amount: 900 } },
        { successOrders: 3, returnOrders: 1, performancePercentage: 75, returnPercentage: 25 },
      ),
    ],
    statuses,
    actsAs,
  );
  assert.equal(row.Employee, "Rina");
  assert.equal(row.Completed, 3);
  assert.equal(row["Completed Amount"], 3000);
  assert.equal(row.Pending, 0, "a status with no orders is 0, not missing");
  assert.equal(row["Return %"], 25);
});

test("a single employee gets no totals row", () => {
  const rows = buildPerformanceExportRows(
    [employee("Rina", { completed: { count: 1, amount: 1 } }, { performancePercentage: 100 })],
    statuses,
    actsAs,
  );
  assert.equal(rows.length, 1);
});

test("the totals row recomputes rates from summed counts", () => {
  const rows = buildPerformanceExportRows(
    [
      // 1 order, 100% performance
      employee("A", { completed: { count: 1, amount: 100 } }, { performancePercentage: 100 }),
      // 9 orders, 0 completed
      employee("B", { pending: { count: 9, amount: 900 } }, { performancePercentage: 0 }),
    ],
    statuses,
    actsAs,
  );
  const total = rows[rows.length - 1];
  assert.equal(total.Employee, "TOTAL");
  assert.equal(total["Total Orders"], 10);
  assert.equal(total["Total Amount"], 1000);
  assert.equal(total.Pending, 9);
  // 1 of 10, not the 50% an average of 100% and 0% would give
  assert.equal(total["Performance %"], 10);
});
