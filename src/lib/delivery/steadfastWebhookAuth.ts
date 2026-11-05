import { timingSafeEqual } from "node:crypto";

function sameToken(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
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
  const tokens = savedTokens
    .map((t) => t?.trim())
    .filter((t): t is string => !!t);
  if (tokens.length === 0) return true;

  const sent = (authorizationHeader ?? "").trim().replace(/^bearer\s+/i, "");
  if (!sent) return false;
  return tokens.some((token) => sameToken(sent, token));
}
