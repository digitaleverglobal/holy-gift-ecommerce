import { test } from "node:test";
import assert from "node:assert/strict";
import { bdPhoneVariants } from "./bdPhoneVariants";

test("bdPhoneVariants lists the canonical form first, then the stored variants", () => {
  assert.deepEqual(bdPhoneVariants("01510213813"), ["+8801510213813", "8801510213813", "01510213813"]);
});
