// ═══════════════════════════════════════════════════════════════
// PHONE NORMALISATION
// ═══════════════════════════════════════════════════════════════
// Customer.phone is stored as "+88" + local MSISDN (e.g. +8801712345678).
// This mirrors the normalisation in POST /api/order exactly so rewards
// issued from a spin resolve to the same customer at checkout.

const BD_LOCAL_PATTERN = /^01[3-9]\d{8}$/;

/**
 * Returns the canonical `+88…` form, or null when the number is not a
 * valid Bangladeshi mobile number.
 */
export function normalizeBdPhone(input: string | undefined | null): string | null {
  if (!input) return null;

  // Strip everything except digits, then peel off any country code.
  let digits = String(input).replace(/\D/g, "");
  if (digits.startsWith("88")) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith("1")) digits = `0${digits}`;

  if (!BD_LOCAL_PATTERN.test(digits)) return null;
  return `+88${digits}`;
}

/** The local form (01XXXXXXXXX) for display. */
export function toLocalBdPhone(normalized: string): string {
  return normalized.replace(/^\+88/, "");
}

export function isValidBdPhone(input: string | undefined | null): boolean {
  return normalizeBdPhone(input) !== null;
}
