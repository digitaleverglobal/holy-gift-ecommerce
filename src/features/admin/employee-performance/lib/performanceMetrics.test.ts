import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bangladeshDayRange,
  computePerformanceRates,
  parseIdList,
  selectEmployeeIds,
} from "./performanceMetrics";

// Built-in slugs act as themselves; a custom status acts as "returned"
const actsAs = (slug: string) => (slug === "courier_returned" ? "returned" : slug);

test("a day is 00:00 to 23:59:59.999 in Dhaka", () => {
  const range = bangladeshDayRange("2026-11-01", "2026-11-07");
  assert.equal(range?.$gte?.toISOString(), "2026-10-31T18:00:00.000Z");
  assert.equal(range?.$lte?.toISOString(), "2026-11-07T17:59:59.999Z");
});

test("no or malformed dates mean no date filter", () => {
  assert.equal(bangladeshDayRange(), undefined);
  assert.equal(bangladeshDayRange("01/11/2026", "x"), undefined);
  assert.deepEqual(Object.keys(bangladeshDayRange("2026-11-01") ?? {}), ["$gte"]);
});

test("performance is completed over all assigned", () => {
  const rates = computePerformanceRates(
    {
      completed: { count: 6, amount: 6000 },
      cancelled: { count: 2, amount: 2000 },
      pending: { count: 2, amount: 2000 },
    },
    actsAs,
  );
  assert.equal(rates.totalAssigned, 10);
  assert.equal(rates.performancePercentage, 60);
});

test("return % is returns over finished (success + returns)", () => {
  const rates = computePerformanceRates(
    {
      completed: { count: 5, amount: 0 },
      delivered: { count: 1, amount: 0 },
      returned: { count: 1, amount: 0 },
      pending_return: { count: 1, amount: 0 },
      // Not finished: left out of the return rate
      in_courier: { count: 4, amount: 0 },
      cancelled: { count: 3, amount: 0 },
    },
    actsAs,
  );
  assert.equal(rates.successOrders, 6);
  assert.equal(rates.returnOrders, 2);
  assert.equal(rates.returnPercentage, 25);
});

test("custom statuses count as the category they act as", () => {
  const rates = computePerformanceRates(
    { completed: { count: 3, amount: 0 }, courier_returned: { count: 1, amount: 0 } },
    actsAs,
  );
  assert.equal(rates.returnOrders, 1);
  assert.equal(rates.returnPercentage, 25);
});

test("no orders gives 0%, not NaN", () => {
  const rates = computePerformanceRates({}, actsAs);
  assert.equal(rates.performancePercentage, 0);
  assert.equal(rates.returnPercentage, 0);
});

test("rates round to two decimals", () => {
  const rates = computePerformanceRates(
    { completed: { count: 1, amount: 0 }, pending: { count: 2, amount: 0 } },
    actsAs,
  );
  assert.equal(rates.performancePercentage, 33.33);
});

test("employee selection: all, only, all except", () => {
  const all = ["a", "b", "c", "d"];
  assert.deepEqual(selectEmployeeIds(all, [], []), all);
  assert.deepEqual(selectEmployeeIds(all, ["b", "d", "zz"], []), ["b", "d"]);
  assert.deepEqual(selectEmployeeIds(all, [], ["a", "c"]), ["b", "d"]);
});

test("id lists parse from a comma string", () => {
  assert.deepEqual(parseIdList(" a, b,,c "), ["a", "b", "c"]);
  assert.deepEqual(parseIdList(undefined), []);
});
