import {
  COURIER_UNLINK_TARGET_ACTS_AS,
  type ActsAsCategory,
  type BehaviorCategory,
} from "@/features/admin/orders/constants/order-constants";

// ═══════════════════════════════════════════════════════════════
// ISOMORPHIC ORDER STATUS HELPERS — pure, no server imports
// ═══════════════════════════════════════════════════════════════
// Imported by BOTH the server registry (orderStatusRegistry.ts) and the
// client hook (src/hooks/useOrderStatuses.ts) so slug resolution, fallback
// styling and transition lookups can never drift between what the API
// accepts and what the UI renders.

export interface RegistryStatusConfig {
  slug: string;
  label: string;
  color: string;
  bgColor: string;
  textColor: string;
  icon?: string;
  actsAs: BehaviorCategory;
  isCustom: boolean;
  isActive: boolean;
  sortOrder: number;
}

/**
 * Payload served by GET /api/admin/order-statuses/active and cached in the
 * client store. Registry data is NEVER put in the session token (plan §14) —
 * it is fetched here and kept fresh with a 60s TTL + invalidation on writes.
 */
export interface OrderStatusRegistryPayload {
  /** built-ins (canonical order) then customs — active AND inactive customs */
  statuses: RegistryStatusConfig[];
  /** Effective transition map for built-ins + active customs */
  transitions: Record<string, string[]>;
  /** Sensible exits per acts_as for inactive/unknown slugs (never-stuck rule) */
  fallbacks: Record<ActsAsCategory, string[]>;
  customCount: number;
  generatedAt: string;
}

/** Neutral badge used for unknown/inactive slugs (matches built-in "other") */
export const NEUTRAL_STATUS_FALLBACK = {
  color: "#6B7280",
  bgColor: "#F3F4F6",
  textColor: "#374151",
  icon: "❓",
} as const;

/** "Waiting for Pickup!" → "waiting_for_pickup" (server generates slugs from
 *  names; the dialog previews the same function so the client sees the slug
 *  that will be stored on orders). */
export function slugifyStatusName(name: string): string {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50)
    .replace(/_+$/g, "");
  return slug || "status";
}

/** Prettify an unknown slug: "waiting_for_pickup" → "Waiting For Pickup" */
export function prettifyStatusSlug(slug: string): string {
  return slug
    .replace(/[_-]+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Resolve any slug to a display config. Unknown/inactive slugs degrade
 * gracefully to a prettified neutral badge instead of "Other" (plan §8).
 */
export function resolveStatusFromList(
  statuses: RegistryStatusConfig[],
  slug: string,
): RegistryStatusConfig {
  const found = statuses.find((s) => s.slug === slug);
  if (found?.isActive) return found;
  if (found) {
    return {
      ...found,
      label: prettifyStatusSlug(slug),
      ...NEUTRAL_STATUS_FALLBACK,
    };
  }
  return {
    slug,
    label: prettifyStatusSlug(slug),
    ...NEUTRAL_STATUS_FALLBACK,
    actsAs: "other",
    isCustom: false,
    isActive: false,
    sortOrder: 9999,
  };
}

/**
 * Statuses an order may be moved to when it is unlinked from a courier.
 * Shared by the unlink API (snapshot.statuses) and the unlink dialog
 * (useOrderStatuses().statuses) so the dropdown can never offer a destination
 * the server rejects. Inactive statuses are never offered.
 */
export function courierUnlinkTargetsFromList(
  statuses: RegistryStatusConfig[],
): RegistryStatusConfig[] {
  return statuses
    .filter(
      (status) =>
        status.isActive && COURIER_UNLINK_TARGET_ACTS_AS.includes(status.actsAs),
    )
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/**
 * Exits for a slug not present in the effective transition map (inactive or
 * unknown): the acts_as category's sensible exits, else "other" exits.
 */
export function fallbackExitsFor(
  fallbacks: Record<ActsAsCategory, string[]> | undefined,
  actsAs: string | undefined,
): string[] {
  if (!fallbacks) return [];
  const direct = actsAs ? fallbacks[actsAs as ActsAsCategory] : undefined;
  const exits = direct ?? fallbacks.other;
  return exits ? [...exits] : [];
}
