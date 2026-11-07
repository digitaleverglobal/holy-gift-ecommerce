import type { PathaoCredentials } from "../types/courier-credential.types";

const FIELDS = ["username", "password", "clientId", "clientSecret"] as const;

/**
 * Applies a form submission to the saved Pathao credentials. Secrets are
 * never sent back to the browser, so a blank field means "keep the saved
 * value", not "clear it".
 */
export function mergePathaoCredentials(
  saved: Partial<PathaoCredentials> | null | undefined,
  input: Record<string, unknown>,
): Partial<PathaoCredentials> {
  const merged: Partial<PathaoCredentials> = {};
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
export function maskPathaoCredentials(
  saved: Partial<PathaoCredentials> | null | undefined,
) {
  return {
    username: saved?.username,
    clientId: saved?.clientId,
    hasPassword: !!saved?.password,
    hasClientSecret: !!saved?.clientSecret,
  };
}

/** Both API credentials are set, so the official issue-token login can be used. */
export function hasPathaoApiCredentials(
  creds: Partial<PathaoCredentials> | null | undefined,
): boolean {
  return !!(creds?.clientId && creds?.clientSecret);
}
