/**
 * Public Steadfast tracking page for an order. Steadfast now sends the link
 * itself when a parcel is booked (https://steadfast.com.bd/tl/<token>), and the
 * token is not the tracking code, so use the saved link. Orders booked before
 * we saved it only have the tracking code: fall back to the old /t/ link, but
 * not for the new SFR-prefixed codes, which that page answers with a 404.
 */
export function steadfastTrackingUrl(order: {
  steadfast_tracking_link?: string | null;
  steadfast_tracking_code?: string | null;
}): string | null {
  const link = order.steadfast_tracking_link?.trim();
  if (link && /^https:\/\//i.test(link)) return link;
  const code = order.steadfast_tracking_code?.trim();
  if (!code || /^SFR/i.test(code)) return null;
  return `https://steadfast.com.bd/t/${encodeURIComponent(code)}`;
}

/**
 * Logs a warning when Steadfast booked a parcel but returned no tracking link,
 * so the gap is visible in server logs instead of being saved silently.
 */
export function warnIfTrackingLinkMissing(
  source: string,
  details: {
    orderId?: string;
    consignmentId?: number | string | null;
    trackingCode?: string | null;
    trackingLink?: string | null;
  },
): void {
  if (details.trackingLink && /^https:\/\//i.test(details.trackingLink.trim())) return;
  console.warn(
    `⚠️ [Steadfast] Booked without a tracking link (${source})`,
    {
      orderId: details.orderId,
      consignmentId: details.consignmentId ?? null,
      trackingCode: details.trackingCode ?? null,
      trackingLink: details.trackingLink ?? null,
    },
  );
}
