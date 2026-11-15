import { test } from "node:test";
import assert from "node:assert/strict";
import {
  maskSteadfastCredentials,
  mergeSteadfastCredentials,
} from "./steadfastCredentials";

test("new keys are saved and trimmed", () => {
  assert.deepEqual(
    mergeSteadfastCredentials(null, { apiKey: " k ", secretKey: "s", authToken: "" }),
    { apiKey: "k", secretKey: "s" },
  );
});

test("blank fields keep the saved secrets", () => {
  const saved = { apiKey: "k", secretKey: "s", authToken: "t", email: "a@b.co", password: "p" };
  assert.deepEqual(
    mergeSteadfastCredentials(saved, { apiKey: "", secretKey: "", email: "a@b.co" }),
    saved,
  );
});

test("a filled field replaces only that secret", () => {
  assert.deepEqual(
    mergeSteadfastCredentials({ apiKey: "old", secretKey: "s" }, { apiKey: "new" }),
    { apiKey: "new", secretKey: "s" },
  );
});

test("old email/password records gain keys without losing the login", () => {
  assert.deepEqual(
    mergeSteadfastCredentials({ email: "a@b.co", password: "p" }, { apiKey: "k", secretKey: "s" }),
    { apiKey: "k", secretKey: "s", email: "a@b.co", password: "p" },
  );
});

test("unknown fields are dropped", () => {
  assert.deepEqual(mergeSteadfastCredentials(null, { apiKey: "k", role: "x" }), { apiKey: "k" });
});

test("the mask never contains a secret", () => {
  const masked = maskSteadfastCredentials({ apiKey: "k", secretKey: "s", password: "p", email: "a@b.co" });
  assert.deepEqual(masked, {
    email: "a@b.co",
    hasApiKey: true,
    hasSecretKey: true,
    hasAuthToken: false,
    hasPassword: true,
  });
});
