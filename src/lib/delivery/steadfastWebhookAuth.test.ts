import { test } from "node:test";
import assert from "node:assert/strict";
import { isSteadfastWebhookAuthorized } from "./steadfastWebhookAuth";

test("no saved token: the check is off", () => {
  assert.equal(isSteadfastWebhookAuthorized(null, []), true);
  assert.equal(isSteadfastWebhookAuthorized(null, [undefined, "", "  "]), true);
});

test("matching bearer token is accepted", () => {
  assert.equal(isSteadfastWebhookAuthorized("Bearer abc123", ["abc123"]), true);
  assert.equal(isSteadfastWebhookAuthorized("bearer abc123", ["abc123"]), true);
});

test("a bare token without the Bearer prefix is accepted", () => {
  assert.equal(isSteadfastWebhookAuthorized("abc123", ["abc123"]), true);
});

test("any account's token is accepted", () => {
  assert.equal(isSteadfastWebhookAuthorized("Bearer second", ["first", "second"]), true);
});

test("missing or wrong token is refused once one is saved", () => {
  assert.equal(isSteadfastWebhookAuthorized(null, ["abc123"]), false);
  assert.equal(isSteadfastWebhookAuthorized("Bearer ", ["abc123"]), false);
  assert.equal(isSteadfastWebhookAuthorized("Bearer abc12", ["abc123"]), false);
  assert.equal(isSteadfastWebhookAuthorized("Bearer abc1234", ["abc123"]), false);
});
