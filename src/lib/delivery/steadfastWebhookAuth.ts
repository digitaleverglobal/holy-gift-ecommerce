import { createHmac, timingSafeEqual } from "node:crypto";

function sameToken(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function savedTokensOf(savedTokens: Array<string | null | undefined>): string[] {
  return savedTokens
    .map((t) => t?.trim())
    .filter((t): t is string => !!t);
}

/**
 * Steadfast also signs each body: `X-Signature` is HMAC-SHA256 of the raw body,
 * keyed with the auth token, in hex. When a signature arrives it must match one
 * saved token. A missing header is not refused here; the Bearer check above
 * still applies. With no token saved the check is off.
 */
export function isSteadfastSignatureValid(
  rawBody: string,
  signatureHeader: string | null,
  savedTokens: Array<string | null | undefined>,
): boolean {
  const tokens = savedTokensOf(savedTokens);
  if (tokens.length === 0) return true;
  const sent = (signatureHeader ?? "").trim().toLowerCase();
  if (!sent) return true;
  return tokens.some((token) =>
    sameToken(
      createHmac("sha256", token).update(rawBody, "utf8").digest("hex"),
      sent,
    ),
  );
}

/**
 * Steadfast sends the auth token from its webhook settings as
 * `Authorization: Bearer <token>`. Any saved account token is accepted, since
 * each Steadfast account posts to the same URL. With no token saved the check
 * is off, so webhooks keep working until one is configured.
 */
export function isSteadfastWebhookAuthorized(
  authorizationHeader: string | null,
  savedTokens: Array<string | null | undefined>,
): boolean {
  const tokens = savedTokensOf(savedTokens);
  if (tokens.length === 0) return true;

  const sent = (authorizationHeader ?? "").trim().replace(/^bearer\s+/i, "");
  if (!sent) return false;
  return tokens.some((token) => sameToken(sent, token));
}
