import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  isSteadfastSignatureValid,
  isSteadfastWebhookAuthorized,
} from "./steadfastWebhookAuth";

const body = '{"notification_type":"delivery_status","consignment_id":1}';
const sign = (token: string, text: string) =>
  createHmac("sha256", token).update(text, "utf8").digest("hex");

test("a correct X-Signature for a saved token is accepted", () => {
  assert.equal(isSteadfastSignatureValid(body, sign("abc123", body), ["abc123"]), true);
  assert.equal(isSteadfastSignatureValid(body, sign("abc123", body).toUpperCase(), ["abc123"]), true);
});

test("a signature made with another token, or over another body, is refused", () => {
  assert.equal(isSteadfastSignatureValid(body, sign("other", body), ["abc123"]), false);
  assert.equal(isSteadfastSignatureValid(body, sign("abc123", body + " "), ["abc123"]), false);
});

test("no signature header is not refused here (the Bearer check still applies)", () => {
  assert.equal(isSteadfastSignatureValid(body, null, ["abc123"]), true);
});

test("signature check is off when no token is saved", () => {
  assert.equal(isSteadfastSignatureValid(body, sign("abc123", body), []), true);
  assert.equal(isSteadfastSignatureValid(body, "bad", [undefined]), true);
});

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
