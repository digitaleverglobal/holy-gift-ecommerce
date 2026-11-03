import { test } from "node:test";
import assert from "node:assert/strict";
import { canRunSeed } from "./seedAccess";

test("a new database (no top admin yet) can be seeded without login", () => {
  assert.equal(canRunSeed({ role: undefined, topAdminCount: 0 }), true);
});

test("once a top admin exists, anonymous and ordinary users are refused", () => {
  assert.equal(canRunSeed({ role: undefined, topAdminCount: 1 }), false);
  assert.equal(canRunSeed({ role: null, topAdminCount: 1 }), false);
  assert.equal(canRunSeed({ role: "admin", topAdminCount: 1 }), false);
  assert.equal(canRunSeed({ role: "customer", topAdminCount: 3 }), false);
});

test("superadmin and masteradmin may seed again", () => {
  assert.equal(canRunSeed({ role: "superadmin", topAdminCount: 1 }), true);
  assert.equal(canRunSeed({ role: "masteradmin", topAdminCount: 2 }), true);
});
