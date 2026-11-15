/**
 * Public Steadfast tracking page for an order. Steadfast now sends the link
 * itself when a parcel is booked (https://steadfast.com.bd/tl/<token>), and the
 * token is not the tracking code, so use the saved link. Orders booked before
 * we saved it only have the tracking code: fall back to the old /t/ link.
 */
export function steadfastTrackingUrl(order: {
  steadfast_tracking_link?: string | null;
  steadfast_tracking_code?: string | null;
}): string | null {
  const link = order.steadfast_tracking_link?.trim();
  if (link && /^https:\/\//i.test(link)) return link;
  const code = order.steadfast_tracking_code?.trim();
  return code ? `https://steadfast.com.bd/t/${encodeURIComponent(code)}` : null;
}
