import { test } from "node:test";
import assert from "node:assert/strict";
import { PERMISSIONS } from "./constants";
import { PERMISSION_CATALOG, type PermissionMeta } from "./catalog";
import {
  BUILTIN_ORDER_STATUSES,
  LEGACY_ORDER_STATUSES,
} from "../../orders/constants/order-constants";
import {
  VIEW_STATUS_PERMISSION,
  applyStatusVisibility,
  canViewOrderStatus,
  orderStatusVisibilityCondition,
  viewPermissionForStatus,
} from "./orderStatusVisibility";
import { buildOrderMatchStage } from "../../order-management/orders/server/orderFilterPipeline";

const V = PERMISSIONS.ORDER_VIEW_STATUS;
const ALL_CODES = Object.values(V) as string[];
const except = (...drop: string[]) => ALL_CODES.filter((c) => !drop.includes(c));

test("every built-in and legacy status has its own view permission", () => {
  for (const { value } of BUILTIN_ORDER_STATUSES) {
    assert.ok(VIEW_STATUS_PERMISSION[value], `${value} has no view permission`);
  }
  for (const slug of LEGACY_ORDER_STATUSES) {
    assert.ok(VIEW_STATUS_PERMISSION[slug], `${slug} has no view permission`);
  }
});

test("new view codes are auto-granted to roles that can open the order list", () => {
  for (const code of ALL_CODES) {
    const meta: PermissionMeta =
      PERMISSION_CATALOG[code as keyof typeof PERMISSION_CATALOG];
    assert.deepEqual(meta.grantFrom, ["ORDER_ALL"], code);
  }
});

test("custom statuses and Hold Follow Up map to the right code", () => {
  assert.equal(viewPermissionForStatus("waiting_for_pickup"), V.CUSTOM);
  assert.equal(viewPermissionForStatus("hold_follow_up"), V.HOLD);
  assert.equal(viewPermissionForStatus("cancelled"), V.CANCELLED);
  const has = (c: string) => c !== V.HOLD;
  assert.equal(canViewOrderStatus("hold_follow_up", has), false);
  assert.equal(canViewOrderStatus("pending", has), true);
});

test("all view codes held → no restriction", () => {
  assert.equal(orderStatusVisibilityCondition(ALL_CODES), null);
});

test("custom allowed → hide only the unticked built-ins", () => {
  assert.deepEqual(orderStatusVisibilityCondition(except(V.COMPLETED, V.CANCELLED)), {
    $nin: ["completed", "cancelled"],
  });
});

test("custom not allowed → only the ticked built-ins", () => {
  assert.deepEqual(orderStatusVisibilityCondition([V.PENDING, V.HOLD]), {
    $in: ["pending", "hold"],
  });
  assert.deepEqual(orderStatusVisibilityCondition([]), { $in: [] });
});

test("visibility narrows a requested status, never widens it", () => {
  const onlyPending = { $in: ["pending"] };
  assert.equal(applyStatusVisibility("pending", onlyPending), "pending");
  assert.deepEqual(applyStatusVisibility("hold", onlyPending), { $in: [] });
  assert.deepEqual(applyStatusVisibility(undefined, onlyPending), onlyPending);
  assert.deepEqual(
    applyStatusVisibility({ $in: ["pending", "hold"] }, { $nin: ["hold"] }),
    { $in: ["pending"] },
  );
  assert.equal(applyStatusVisibility("hold", null), "hold");
});

test("the order table hides statuses even for orders assigned to the employee", () => {
  const adminId = "64b000000000000000000001";
  const scope = {
    restrictToAssignee: adminId,
    statusVisibility: orderStatusVisibilityCondition(except(V.COMPLETED)),
  };
  const all = buildOrderMatchStage({}, scope);
  assert.equal(String(all.assigned_to), adminId);
  assert.deepEqual(all.order_status, { $nin: ["completed"] });

  // Opening the hidden tab directly (e.g. ?ref=completed) matches nothing
  assert.deepEqual(buildOrderMatchStage({ ref: "completed" }, scope).order_status, {
    $in: [],
  });
  assert.equal(buildOrderMatchStage({ ref: "pending" }, scope).order_status, "pending");
});
