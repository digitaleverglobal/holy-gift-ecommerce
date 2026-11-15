import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hasPathaoApiCredentials,
  maskPathaoCredentials,
  mergePathaoCredentials,
} from "./pathaoCredentials";

const saved = {
  username: "shop@example.com",
  password: "old-pass",
  clientId: "cid",
  clientSecret: "csecret",
};

test("blank secrets keep the saved values", () => {
  const merged = mergePathaoCredentials(saved, {
    username: "shop@example.com",
    password: "",
    clientId: "cid",
    clientSecret: "  ",
  });
  assert.deepEqual(merged, saved);
});

test("submitted values replace saved ones, trimmed", () => {
  const merged = mergePathaoCredentials(saved, {
    username: "shop@example.com",
    clientSecret: " new-secret ",
  });
  assert.equal(merged.clientSecret, "new-secret");
  assert.equal(merged.password, "old-pass");
});

test("API credentials can be added to an old username/password record", () => {
  const merged = mergePathaoCredentials(
    { username: "shop@example.com", password: "p" },
    { clientId: "cid", clientSecret: "cs" },
  );
  assert.ok(hasPathaoApiCredentials(merged));
});

test("the mask never exposes secrets", () => {
  const masked = maskPathaoCredentials(saved);
  assert.deepEqual(masked, {
    username: "shop@example.com",
    clientId: "cid",
    hasPassword: true,
    hasClientSecret: true,
  });
  assert.ok(!JSON.stringify(masked).includes("csecret"));
  assert.ok(!JSON.stringify(masked).includes("old-pass"));
});

test("API login needs both client id and client secret", () => {
  assert.equal(hasPathaoApiCredentials({ clientId: "cid" }), false);
  assert.equal(hasPathaoApiCredentials(null), false);
});
