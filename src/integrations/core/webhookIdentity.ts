// A stable per-store webhook key identifies our subscription even when the
// public hostname changes. Never match another store's callback by topic alone.
export function sameWebhookPath(remoteUrl: string | undefined, deliveryUrl: string) {
  if (!remoteUrl) return false;
  try {
    return new URL(remoteUrl).pathname === new URL(deliveryUrl).pathname;
  } catch {
    return false;
  }
}
