import "server-only";

export const SHOPIFY_API_VERSION = "2026-07";
export const SHOPIFY_SCOPES = [
  "read_orders",
  "read_customers",
  "write_products",
] as const;

export function shopifyAppConfig() {
  const clientId = process.env.SHOPIFY_API_KEY?.trim();
  const clientSecret = process.env.SHOPIFY_API_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error(
      "SHOPIFY_API_KEY and SHOPIFY_API_SECRET must be configured",
    );
  }
  return { clientId, clientSecret };
}
