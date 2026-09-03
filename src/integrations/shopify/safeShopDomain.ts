import "server-only";

const SHOP_DOMAIN = /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i;

export function normalizeShopifyDomain(value: string) {
  const trimmed = value.trim().toLowerCase();
  const candidate = trimmed.includes("://")
    ? new URL(trimmed).hostname.toLowerCase()
    : trimmed.replace(/^\/+|\/+$/g, "");
  if (!SHOP_DOMAIN.test(candidate) || candidate.length > 255) {
    throw new Error("Enter a valid Shopify domain such as store.myshopify.com");
  }
  return candidate;
}

export function shopifyOrigin(domain: string) {
  return `https://${normalizeShopifyDomain(domain)}`;
}
