import type { SpinPageTarget } from "../types/spinAndWin.types";

// ═══════════════════════════════════════════════════════════════
// PAGE TARGETING
// ═══════════════════════════════════════════════════════════════
// Decides whether the wheel belongs on the page the visitor is looking
// at. Pure functions so the admin form, the save routes and the
// storefront launcher all agree on what each target means.
//
// This storefront serves two different product pages, and they are
// separate targets rather than one:
//   /products/<slug>  — the product details page
//   /product/<slug>   — the landing page
// `/products` on its own is the product listing and matches neither.

/** Route prefix for each product-shaped target. */
const TARGET_PREFIX: Partial<Record<SpinPageTarget, string>> = {
  product_details: "products",
  landing_page: "product",
};

const PRODUCT_PREFIXES = Object.values(TARGET_PREFIX) as string[];

/** Strips a pasted path or URL down to a bare, lowercase slug. */
export function normalizeProductSlug(raw: string): string {
  const parts = (raw || "")
    .split(/[?#]/)[0]
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return "";

  if (parts.length > 1 && PRODUCT_PREFIXES.includes(parts[0].toLowerCase())) {
    parts.shift();
  }
  return (parts[0] || "").toLowerCase();
}

/** Splits a newline/comma separated list into normalised, unique slugs. */
export function parseProductSlugList(raw: string): string[] {
  const slugs = (raw || "").split(/[\n,]/).map(normalizeProductSlug).filter(Boolean);
  return [...new Set(slugs)];
}

/**
 * The route prefix and slug a pathname points at, or null when it is not
 * a product page of either shape.
 */
export function parseProductPath(
  pathname: string,
): { prefix: string; slug: string } | null {
  const parts = (pathname || "")
    .split(/[?#]/)[0]
    .split("/")
    .filter(Boolean);

  // Exactly prefix + slug. `/products` alone is the listing page, and
  // anything deeper is a sub-route we don't treat as a product page.
  if (parts.length !== 2) return null;

  const prefix = parts[0].toLowerCase();
  if (!PRODUCT_PREFIXES.includes(prefix)) return null;

  return { prefix, slug: parts[1].toLowerCase() };
}

/** Whether the wheel is allowed to auto-open on this path. */
export function matchesPageTarget(params: {
  pathname: string;
  pageTarget: SpinPageTarget;
  targetProductSlugs?: string[];
}): boolean {
  const { pathname, pageTarget, targetProductSlugs = [] } = params;

  if (pageTarget === "all_pages") return true;

  if (pageTarget === "homepage") {
    return (pathname || "").split(/[?#]/)[0].replace(/\/+$/, "") === "";
  }

  const expectedPrefix = TARGET_PREFIX[pageTarget];
  if (!expectedPrefix) return false;

  const parsed = parseProductPath(pathname);
  if (!parsed || parsed.prefix !== expectedPrefix) return false;

  // An empty list means every page of that shape, so a campaign keeps
  // working if the admin clears their product selection.
  if (targetProductSlugs.length === 0) return true;
  return targetProductSlugs.some(
    (target) => normalizeProductSlug(target) === parsed.slug,
  );
}
