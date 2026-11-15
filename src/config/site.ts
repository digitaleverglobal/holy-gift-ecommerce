/**
 * Which website this deployment is. One codebase serves several storefronts
 * (Holy Gift, Kafela); each server sets NEXT_PUBLIC_BASE_URL in its env file.
 * The fallback is Holy Gift's address so Holy Gift is unchanged when unset.
 *
 * Client-safe: NEXT_PUBLIC_* values are inlined at build time, and each
 * server builds its own copy. Keep server-only values out of this file.
 */
const DEFAULT_SITE_URL = "https://holygift.com.bd";

/** Site origin without a trailing slash, e.g. "https://holygift.com.bd". */
export function siteUrl(
  value: string | undefined = process.env.NEXT_PUBLIC_BASE_URL,
): string {
  return (value?.trim() || DEFAULT_SITE_URL).replace(/\/+$/, "");
}

/** Address as printed for customers, e.g. "www.holygift.com.bd". */
export function siteDisplayAddress(
  value: string | undefined = process.env.NEXT_PUBLIC_BASE_URL,
): string {
  const host = new URL(siteUrl(value)).host;
  return host.startsWith("www.") ? host : `www.${host}`;
}
