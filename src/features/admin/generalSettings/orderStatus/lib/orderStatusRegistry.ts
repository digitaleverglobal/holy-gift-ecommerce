import {
  BUILTIN_ORDER_STATUSES,
  BUILTIN_STATUS_TRANSITIONS,
  FALLBACK_TRANSITIONS_BY_ACTS_AS,
  LEGACY_ORDER_STATUSES,
  ActsAsCategory,
  BehaviorCategory,
} from "@/features/admin/orders/constants/order-constants";
import { OrderStatusModel } from "../schema/orderStatusSchema";
import { BadRequestError } from "@/lib/errors/custom-errors";
import {
  NEUTRAL_STATUS_FALLBACK,
  prettifyStatusSlug,
  resolveStatusFromList,
  RegistryStatusConfig,
} from "./orderStatusShared";

// Re-exported so existing consumers can keep importing them from the registry.
export { prettifyStatusSlug };
export type { RegistryStatusConfig };

// ═══════════════════════════════════════════════════════════════
// ORDER STATUS REGISTRY — single source of truth
// ═══════════════════════════════════════════════════════════════
// Merges code-owned built-in statuses with DB custom statuses into one
// snapshot: display configs + the effective transition map. All server-side
// consumers (update APIs, bulk update, IVR, validator) ask the registry
// instead of reading static constants. See CUSTOM_ORDER_STATUS_PLAN.md §8/§9.

export interface OrderStatusSnapshot {
  /** built-ins (canonical order) then active+inactive customs (sort_order) */
  statuses: RegistryStatusConfig[];
  /**
   * Effective transition map (plan §9.3):
   * BUILTIN_STATUS_TRANSITIONS ∪ {custom.slug → its transitions_to}
   *                            ∪ {s → custom.slug for s in its available_from}
   * Built-in rules are never weakened — customs only ADD edges.
   * Inactive customs have NO entry here (fallback exits apply instead).
   */
  transitions: Record<string, string[]>;
  /** Slugs a status field may legally hold: built-ins ∪ legacy ∪ all customs (active + inactive) */
  knownSlugs: Set<string>;
  customCount: number;
}

const CACHE_TTL_MS = 60_000;

let cachedSnapshot: OrderStatusSnapshot | null = null;
let cacheExpiresAt = 0;
let inflight: Promise<OrderStatusSnapshot> | null = null;

/**
 * Force-invalidate the registry cache. Called by status CRUD writes (Phase 2)
 * so changes show up immediately without waiting for the TTL.
 */
export function invalidateOrderStatusCache(): void {
  cachedSnapshot = null;
  cacheExpiresAt = 0;
}

/**
 * Get the merged snapshot (60s in-memory TTL cache).
 * Never throws on DB failure — falls back to built-ins only so order saves
 * and order flows can never be blocked by a status-config outage.
 */
export async function getOrderStatusSnapshot(): Promise<OrderStatusSnapshot> {
  if (cachedSnapshot && Date.now() < cacheExpiresAt) return cachedSnapshot;
  if (inflight) return inflight;

  inflight = loadSnapshot()
    .then((snapshot) => {
      cachedSnapshot = snapshot;
      cacheExpiresAt = Date.now() + CACHE_TTL_MS;
      return snapshot;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

interface LeanCustomStatus {
  name: string;
  slug: string;
  color: string;
  icon?: string;
  acts_as: ActsAsCategory;
  available_from?: string[];
  transitions_to?: string[];
  sort_order: number;
  is_active: boolean;
}

async function loadSnapshot(): Promise<OrderStatusSnapshot> {
  let customs: LeanCustomStatus[] = [];
  try {
    customs = await fetchCustomStatuses();
  } catch (error) {
    console.error(
      "[orderStatusRegistry] Failed to load custom statuses — falling back to built-ins:",
      error,
    );
  }

  return buildSnapshot(customs);
}

async function fetchCustomStatuses(): Promise<LeanCustomStatus[]> {
  return OrderStatusModel.find({})
    .select(
      "name slug color icon acts_as available_from transitions_to sort_order is_active",
    )
    .sort({ sort_order: 1, createdAt: 1 })
    .lean<LeanCustomStatus[]>();
}

function buildSnapshot(customs: LeanCustomStatus[]): OrderStatusSnapshot {
  const statuses: RegistryStatusConfig[] = [
    ...BUILTIN_ORDER_STATUSES.map((builtin) => ({
      slug: builtin.value,
      label: builtin.label,
      color: builtin.color,
      bgColor: builtin.bgColor,
      textColor: builtin.textColor,
      icon: builtin.icon,
      actsAs: builtin.actsAs,
      isCustom: false,
      isActive: true,
      sortOrder: builtin.sortOrder,
    })),
    ...customs.map((custom) => ({
      slug: custom.slug,
      label: custom.name,
      color: custom.color,
      bgColor: deriveBgColor(custom.color),
      textColor: deriveTextColor(custom.color),
      icon: custom.icon || undefined,
      actsAs: custom.acts_as as BehaviorCategory,
      isCustom: true,
      isActive: custom.is_active,
      // customs sort after built-ins unless given a small explicit sort_order
      sortOrder: Math.max(custom.sort_order, 100),
    })),
  ];

  const builtinSlugs = new Set(BUILTIN_ORDER_STATUSES.map((s) => s.value));
  const activeCustomSlugs = new Set(
    customs.filter((c) => c.is_active).map((c) => c.slug),
  );
  const resolvableSlugs = (
    slugs: string[] | undefined,
    sourceSlug: string,
  ): string[] =>
    (slugs ?? []).filter((slug) => {
      const known = builtinSlugs.has(slug) || activeCustomSlugs.has(slug);
      if (!known) {
        console.warn(
          `[orderStatusRegistry] Ignoring dangling slug "${slug}" referenced by custom status "${sourceSlug}"`,
        );
      }
      return known;
    });

  // ── Effective transition map ─────────────────────────────────
  // 1) Seed with the protected built-in matrix + empty entries for active customs.
  const transitions: Record<string, string[]> = {};
  for (const [slug, targets] of Object.entries(BUILTIN_STATUS_TRANSITIONS)) {
    transitions[slug] = [...targets];
  }
  for (const slug of activeCustomSlugs) {
    if (!transitions[slug]) transitions[slug] = [];
  }

  // 2) Outbound edges for active customs (replace semantics — admin-controlled).
  for (const custom of customs) {
    if (!custom.is_active) continue;
    transitions[custom.slug] = resolvableSlugs(
      custom.transitions_to,
      custom.slug,
    );
  }

  // 3) Inbound edges: every status in available_from gains an edge to the custom.
  //    Order-independent: seeding/outbound run before any inbound append.
  for (const custom of customs) {
    if (!custom.is_active) continue;
    for (const source of resolvableSlugs(custom.available_from, custom.slug)) {
      if (
        builtinSlugs.has(source) &&
        (BUILTIN_STATUS_TRANSITIONS[source]?.length ?? 0) === 0
      ) {
        console.warn(
          `[orderStatusRegistry] Ignoring transition from protected terminal status "${source}" to custom status "${custom.slug}"`,
        );
        continue;
      }
      if (!transitions[source]) transitions[source] = [];
      if (!transitions[source].includes(custom.slug)) {
        transitions[source].push(custom.slug);
      }
    }
  }

  // knownSlugs: everything legal on an order — built-ins, legacy, all customs
  // (inactive customs stay valid on existing orders; see plan §14).
  const knownSlugs = new Set<string>([
    ...builtinSlugs,
    ...LEGACY_ORDER_STATUSES,
    ...customs.map((c) => c.slug),
  ]);

  return {
    statuses,
    transitions,
    knownSlugs,
    customCount: customs.length,
  };
}

// ── Resolution helpers ────────────────────────────────────────

/**
 * Resolve any slug to a display config. Unknown/inactive slugs degrade
 * gracefully to a prettified neutral badge instead of "Other" (plan §8).
 * (Shared implementation in orderStatusShared.ts — same logic client-side.)
 */
export function resolveStatusFromSnapshot(
  snapshot: OrderStatusSnapshot,
  slug: string,
): RegistryStatusConfig {
  return resolveStatusFromList(snapshot.statuses, slug);
}

export async function resolveStatus(
  slug: string,
): Promise<RegistryStatusConfig> {
  return resolveStatusFromSnapshot(await getOrderStatusSnapshot(), slug);
}

/**
 * Effective transitions FROM a slug:
 * - built-in / active custom → its entry in the effective map
 * - inactive custom → its acts_as category's sensible exits (never stuck)
 * - unknown slug → "other" exits
 */
export function getEffectiveTransitionsFromSnapshot(
  snapshot: OrderStatusSnapshot,
  slug: string,
): string[] {
  const direct = snapshot.transitions[slug];
  if (direct) return direct;

  const config = snapshot.statuses.find((s) => s.slug === slug);
  const fallback =
    FALLBACK_TRANSITIONS_BY_ACTS_AS[config?.actsAs as ActsAsCategory] ??
    FALLBACK_TRANSITIONS_BY_ACTS_AS.other;
  return [...fallback];
}

export async function getEffectiveTransitions(slug: string): Promise<string[]> {
  return getEffectiveTransitionsFromSnapshot(
    await getOrderStatusSnapshot(),
    slug,
  );
}

/**
 * Server-side gatekeeper for every status change (update APIs, bulk, IVR).
 * Throws BadRequestError with the allowed targets on violation.
 */
export function assertTransitionAllowedFromSnapshot(
  snapshot: OrderStatusSnapshot,
  from: string,
  to: string,
): void {
  const allowed = getEffectiveTransitionsFromSnapshot(snapshot, from);
  if (!allowed.includes(to)) {
    throw new BadRequestError(
      `Invalid status transition from "${from}" to "${to}". Allowed transitions: ${
        allowed.length ? allowed.join(", ") : "none"
      }`,
    );
  }
}

export async function assertTransitionAllowed(
  from: string,
  to: string,
): Promise<void> {
  assertTransitionAllowedFromSnapshot(await getOrderStatusSnapshot(), from, to);
}

/**
 * Business-behavior category for a slug. Custom statuses resolve to their
 * configured acts_as; unknown/inactive slugs degrade to "other" (no side
 * effects) so business automation can never misfire on them.
 */
export function getActsAsFromSnapshot(
  snapshot: OrderStatusSnapshot,
  slug: string,
): BehaviorCategory {
  return resolveStatusFromSnapshot(snapshot, slug).actsAs;
}

export async function getActsAs(slug: string): Promise<BehaviorCategory> {
  return getActsAsFromSnapshot(await getOrderStatusSnapshot(), slug);
}

/** Is this slug legal on an order? (built-ins ∪ legacy ∪ all customs) */
export async function isKnownOrderStatus(slug: string): Promise<boolean> {
  const snapshot = await getOrderStatusSnapshot();
  return snapshot.knownSlugs.has(slug);
}

// ── Color derivation for custom statuses ─────────────────────

/** 15% alpha tint of the base color (8-digit hex — safe in class names) */
function deriveBgColor(hex: string): string {
  if (!/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex)) {
    return NEUTRAL_STATUS_FALLBACK.bgColor;
  }
  const expanded =
    hex.length === 4
      ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
      : hex;
  return `${expanded}26`;
}

function deriveTextColor(hex: string): string {
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex)
    ? hex
    : NEUTRAL_STATUS_FALLBACK.textColor;
}
