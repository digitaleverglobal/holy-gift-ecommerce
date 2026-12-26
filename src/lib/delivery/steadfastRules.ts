// Pure helpers for Steadfast bulk sending. Kept free of DB/HTTP imports so they
// can be unit-tested directly.

/** Stop a batch after this many server-side failures in a row. */
export const MAX_CONSECUTIVE_SERVER_ERRORS = 5;

export const STEADFAST_BATCH_PAUSED_MESSAGE =
  "Not attempted: Steadfast returned repeated server errors, so the batch was paused. Retry these orders later.";

/** Server-side failures (5xx or timeout). Client errors (4xx) are not counted. */
export function isSteadfastServerFailure(status: number | undefined): boolean {
  return status === 408 || (typeof status === "number" && status >= 500);
}

/**
 * Tracks consecutive server failures across a batch. Any non-server result
 * resets the count, so only an unbroken run of 5xx/timeouts trips it.
 */
export function createServerErrorTracker(limit = MAX_CONSECUTIVE_SERVER_ERRORS) {
  let consecutive = 0;
  return {
    record(status: number | undefined) {
      consecutive = isSteadfastServerFailure(status) ? consecutive + 1 : 0;
    },
    tripped(): boolean {
      return consecutive >= limit;
    },
  };
}

/** Digits only; strips the country code ("88" / "+880") when the number is 13 digits. */
export function formatBangladeshPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("88") && digits.length === 13) return digits.substring(2);
  return digits;
}

/**
 * Alternative phone is optional. Return the 11-digit number, or undefined when
 * it is missing or malformed, so one bad optional field does not fail the order.
 */
export function normalizeOptionalPhone(
  raw: string | null | undefined,
  format: (value: string) => string,
): string | undefined {
  if (!raw) return undefined;
  const formatted = format(raw);
  return /^\d{11}$/.test(formatted) ? formatted : undefined;
}
