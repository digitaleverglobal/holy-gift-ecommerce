import type {
  FraudCheckResult,
  SteadfastCredentials,
  SteadfastScoreResponse,
} from "@/features/admin/courier-credentials/types/courier-credential.types";

export const STEADFAST_API_BASE_URL = "https://portal.packzy.com/api/v1";

/** True when the merchant API keys are saved, so the score API can be used. */
export function hasSteadfastApiKeys(
  credentials: Partial<SteadfastCredentials> | null | undefined,
): boolean {
  return !!credentials?.apiKey && !!credentials?.secretKey;
}

/** Steadfast expects a local 11-digit number: 01XXXXXXXXX. */
export function toSteadfastPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.startsWith("880") ? digits.slice(2) : digits;
}

const nullableNumber = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

/**
 * Maps GET /fraud_check/score/{phone} to a FraudCheckResult.
 *
 * Steadfast fills in delivered_count / cancelled_count only for merchants who
 * book regularly; otherwise they are null ("not shown", not 0). The ratios are
 * null when nothing has finished for the number ("unknown", not a clean
 * record). In both cases the counts stay null so nobody totals them as zero.
 */
export function parseSteadfastScore(data: SteadfastScoreResponse): FraudCheckResult {
  const delivered = nullableNumber(data.delivered_count);
  const cancelled = nullableNumber(data.cancelled_count);
  const deliveryRatio = nullableNumber(data.delivery_ratio);
  const cancellationRatio = nullableNumber(data.cancellation_ratio);

  const base = {
    source: "steadfast",
    risk: null,
    deliveryRatio,
    cancellationRatio,
    volumeRange: data.volume_range ?? null,
    totalReports: nullableNumber(data.total_reports),
  } as const;

  if (delivered !== null && cancelled !== null) {
    return {
      ...base,
      total: delivered + cancelled,
      success: delivered,
      failed: cancelled,
    };
  }

  const error =
    deliveryRatio === null
      ? "No finished Steadfast parcels for this number"
      : `Steadfast hides counts until you book regularly (delivered ${deliveryRatio}%, cancelled ${cancellationRatio ?? "?"}%)`;

  return { ...base, total: null, success: null, failed: null, error };
}
