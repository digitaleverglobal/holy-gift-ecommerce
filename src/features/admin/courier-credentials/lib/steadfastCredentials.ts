import type { SteadfastCredentials } from "../types/courier-credential.types";

const FIELDS = ["apiKey", "secretKey", "authToken", "email", "password"] as const;

/**
 * Applies a form submission to the saved Steadfast credentials. Secrets are
 * never sent back to the browser, so a blank field means "keep the saved
 * value", not "clear it".
 */
export function mergeSteadfastCredentials(
  saved: Partial<SteadfastCredentials> | null | undefined,
  input: Record<string, unknown>,
): Partial<SteadfastCredentials> {
  const merged: Partial<SteadfastCredentials> = {};
  for (const field of FIELDS) {
    const value = input[field];
    const submitted = typeof value === "string" ? value.trim() : "";
    const kept = saved?.[field];
    if (submitted) merged[field] = submitted;
    else if (kept) merged[field] = kept;
  }
  return merged;
}

/** What the settings page may see: which secrets are saved, never their values. */
export function maskSteadfastCredentials(
  saved: Partial<SteadfastCredentials> | null | undefined,
) {
  return {
    email: saved?.email,
    hasApiKey: !!saved?.apiKey,
    hasSecretKey: !!saved?.secretKey,
    hasAuthToken: !!saved?.authToken,
    hasPassword: !!saved?.password,
  };
}
