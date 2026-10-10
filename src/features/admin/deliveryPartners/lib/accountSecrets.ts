import "server-only";
import { randomBytes } from "node:crypto";

/** Random secret we give Pathao; it comes back in X-PATHAO-Signature. */
export function generateWebhookSecret() {
  return randomBytes(32).toString("hex");
}

/** Account as sent to the settings UI: cached OAuth tokens never leave the server. */
export function withoutOAuthTokens<T extends Record<string, unknown>>(account: T) {
  const {
    oauth_access_token: _accessToken,
    oauth_refresh_token: _refreshToken,
    oauth_token_expires_at: _expiresAt,
    ...rest
  } = account;
  return rest;
}

/**
 * Account as sent to order pages (courier pickers): no credentials or secrets
 * at all, only what is needed to choose an account.
 */
export function publicAccountFields(account: {
  _id: { toString(): string };
  account_name: string;
  account_label?: string;
  is_active: boolean;
  sandbox?: boolean;
}) {
  return {
    id: account._id.toString(),
    account_name: account.account_name,
    account_label: account.account_label,
    is_active: account.is_active,
    sandbox: Boolean(account.sandbox),
  };
}
