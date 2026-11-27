import { test } from "node:test";
import assert from "node:assert/strict";
import {
  permissionForStatusChange,
  permissionsToCreateOrderWithStatus,
} from "./orderStatusPermission";

test("each built-in status maps to its own permission", () => {
  assert.equal(permissionForStatusChange("confirmed"), "ORDER_CONFIRMED");
  assert.equal(permissionForStatusChange("Cancelled"), "ORDER_CANCELED");
  assert.equal(permissionForStatusChange("canceled"), "ORDER_CANCELED");
  assert.equal(permissionForStatusChange("failed"), "ORDER_FAILED");
});

test("a custom status falls back to the single-update permission", () => {
  assert.equal(permissionForStatusChange("my_custom_status"), "UPDATE_STATUS_SINGLE");
});

test("creating an order as Completed also needs 'Create directly as Completed'", () => {
  assert.deepEqual(permissionsToCreateOrderWithStatus("completed"), [
    "ORDER_COMPLETED",
    "ORDER_COMPLETED_FROM_CREATE_PAGE",
  ]);
});

test("other statuses on the create page need only their own permission", () => {
  assert.deepEqual(permissionsToCreateOrderWithStatus("pending"), ["ORDER_PENDING"]);
  assert.deepEqual(permissionsToCreateOrderWithStatus("confirmed"), ["ORDER_CONFIRMED"]);
});
