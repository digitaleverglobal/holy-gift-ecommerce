import { StatusCodes } from "http-status-codes";
import {
  AppError,
  AlreadyExistsError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { ErrorCodes } from "@/lib/types/api";
import {
  BUILTIN_ORDER_STATUSES,
  BUILTIN_STATUS_TRANSITIONS,
  FALLBACK_TRANSITIONS_BY_ACTS_AS,
  LEGACY_ORDER_STATUSES,
} from "@/features/admin/orders/constants/order-constants";
import { OrderStatusModel, IOrderStatusDoc } from "../schema/orderStatusSchema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import type { IOrderStatus } from "../types/orderStatusTypes";
import type {
  OrderStatusRegistryPayload,
  RegistryStatusConfig,
} from "./orderStatusShared";
import { slugifyStatusName } from "./orderStatusShared";

export { slugifyStatusName };
import {
  invalidateOrderStatusCache,
  getOrderStatusSnapshot,
} from "./orderStatusRegistry";
import type {
  CreateOrderStatusInput,
  UpdateOrderStatusInput,
} from "../validation/orderStatusValidation";

// ═══════════════════════════════════════════════════════════════
// ORDER STATUS SERVICE — CRUD for custom order statuses
// ═══════════════════════════════════════════════════════════════
// All writes invalidate the registry cache (invalidateOrderStatusCache) so
// order flows see changes immediately instead of waiting for the 60s TTL.
// Delete guard + displayed usage counts are computed LIVE from the orders
// collection, so the guard is correct even before Phase 3 wires the stored
// usage_count maintenance.

const BUILTIN_SLUGS: string[] = BUILTIN_ORDER_STATUSES.map((s) => s.value);
const LEGACY_SLUGS: string[] = [...LEGACY_ORDER_STATUSES];
const PROTECTED_TERMINAL_SLUGS = new Set(
  Object.entries(BUILTIN_STATUS_TRANSITIONS)
    .filter(([, targets]) => targets.length === 0)
    .map(([slug]) => slug),
);

// ── Uniqueness / reference validation ─────────────────────────

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function assertNameAvailable(
  name: string,
  excludeId?: string,
): Promise<void> {
  const clash = await OrderStatusModel.findOne({
    name: { $regex: `^${escapeRegex(name)}$`, $options: "i" },
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
  }).lean();
  if (clash) {
    throw new AlreadyExistsError(`A status named "${name}" already exists.`);
  }
}

/**
 * Slug is server-generated from the name and collision-proofed with a numeric
 * suffix. Collision with a built-in/legacy slug is REJECTED (plan §7) — the
 * client must pick a different name instead of shadowing a core status.
 */
async function generateUniqueSlug(name: string): Promise<string> {
  const base = slugifyStatusName(name);
  if (BUILTIN_SLUGS.includes(base) || LEGACY_SLUGS.includes(base)) {
    throw new BadRequestError(
      `"${name}" maps to the built-in status slug "${base}". Please choose a different name.`,
    );
  }
  let candidate = base;
  let suffix = 2;
  while (await OrderStatusModel.exists({ slug: candidate })) {
    const suffixText = `_${suffix}`;
    candidate = `${base.slice(0, 50 - suffixText.length)}${suffixText}`;
    suffix += 1;
    if (suffix > 100) {
      throw new AlreadyExistsError(
        "Could not generate a unique slug for this name.",
      );
    }
  }
  return candidate;
}

/**
 * available_from / transitions_to may only reference slugs the registry knows:
 * built-ins, legacy, or existing customs (active or inactive — dangling refs
 * to later-deleted customs are ignored at merge time, plan §14).
 */
async function getReferenceableSlugs(): Promise<Set<string>> {
  const customs = await OrderStatusModel.find({})
    .select("slug")
    .lean<{ slug: string }[]>();
  return new Set<string>([
    ...BUILTIN_SLUGS,
    ...LEGACY_SLUGS,
    ...customs.map((c) => c.slug),
  ]);
}

async function assertReferencesKnown(
  slugs: string[] | undefined,
  fieldLabel: string,
  known: Set<string>,
): Promise<void> {
  if (!slugs || slugs.length === 0) return;
  const unknown = slugs.filter((slug) => !known.has(slug));
  if (unknown.length > 0) {
    throw new BadRequestError(
      `Unknown status${unknown.length > 1 ? "es" : ""} "${unknown.join('", "')}" in ${fieldLabel}.`,
    );
  }
}

function assertNoProtectedTerminalSources(slugs: string[] | undefined): void {
  const protectedSources = (slugs ?? []).filter((slug) =>
    PROTECTED_TERMINAL_SLUGS.has(slug),
  );
  if (protectedSources.length > 0) {
    throw new BadRequestError(
      `Terminal built-in status${protectedSources.length > 1 ? "es" : ""} "${protectedSources.join('", "')}" cannot transition to a custom status.`,
    );
  }
}

// ── Live usage counts (delete guard + settings list) ──────────

async function getLiveUsageCounts(
  slugs: string[],
): Promise<Map<string, number>> {
  if (slugs.length === 0) return new Map();
  const rows = await OrderModel.aggregate<{ _id: string; count: number }>([
    { $match: { order_status: { $in: slugs } } },
    { $group: { _id: "$order_status", count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [row._id, row.count]));
}

function formatStatusDoc(doc: IOrderStatusDoc): IOrderStatus {
  return {
    _id: String(doc._id),
    name: doc.name,
    slug: doc.slug,
    color: doc.color,
    icon: doc.icon || undefined,
    acts_as: doc.acts_as,
    available_from: doc.available_from,
    transitions_to: doc.transitions_to,
    sort_order: doc.sort_order,
    is_active: doc.is_active,
    is_system: doc.is_system,
    usage_count: doc.usage_count,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

// ── CRUD ──────────────────────────────────────────────────────

export async function createOrderStatus(
  input: CreateOrderStatusInput,
): Promise<IOrderStatus> {
  await assertNameAvailable(input.name);
  const slug = await generateUniqueSlug(input.name);
  const known = await getReferenceableSlugs();
  await assertReferencesKnown(input.available_from, "available_from", known);
  await assertReferencesKnown(input.transitions_to, "transitions_to", known);
  assertNoProtectedTerminalSources(input.available_from);

  const created = await OrderStatusModel.create({
    ...input,
    // An order can't enter a status from that same status — drop the no-op edge
    available_from: input.available_from.filter((s) => s !== slug),
    slug,
    is_system: false,
    usage_count: 0,
  });

  invalidateOrderStatusCache();
  return formatStatusDoc(created);
}

export async function updateOrderStatus(
  id: string,
  input: UpdateOrderStatusInput,
): Promise<IOrderStatus> {
  const doc = await OrderStatusModel.findById(id);
  if (!doc) throw new NotFoundError("Order status not found");
  if (doc.is_system) {
    throw new BadRequestError("Built-in statuses cannot be edited");
  }

  if (input.name && input.name.toLowerCase() !== doc.name.toLowerCase()) {
    await assertNameAvailable(input.name, id);
  }

  const known = await getReferenceableSlugs();
  await assertReferencesKnown(input.available_from, "available_from", known);
  await assertReferencesKnown(input.transitions_to, "transitions_to", known);
  assertNoProtectedTerminalSources(input.available_from);

  if (input.name !== undefined) doc.name = input.name;
  if (input.color !== undefined) doc.color = input.color;
  if (input.icon !== undefined) doc.icon = input.icon;
  if (input.acts_as !== undefined) doc.acts_as = input.acts_as;
  if (input.available_from !== undefined) {
    doc.available_from = input.available_from.filter((s) => s !== doc.slug);
  }
  if (input.transitions_to !== undefined) {
    doc.transitions_to = input.transitions_to;
  }
  if (input.sort_order !== undefined) doc.sort_order = input.sort_order;
  if (input.is_active !== undefined) doc.is_active = input.is_active;

  await doc.save();
  invalidateOrderStatusCache();
  return formatStatusDoc(doc);
}

export async function deleteOrderStatus(id: string): Promise<void> {
  const doc = await OrderStatusModel.findById(id);
  if (!doc) throw new NotFoundError("Order status not found");
  if (doc.is_system) {
    throw new BadRequestError("Built-in statuses cannot be deleted");
  }

  const usageCount = (await getLiveUsageCounts([doc.slug])).get(doc.slug) ?? 0;
  if (usageCount > 0) {
    throw new AppError(
      `Cannot delete "${doc.name}" — ${usageCount} order${usageCount === 1 ? "" : "s"} currently use this status. Deactivate it instead.`,
      StatusCodes.CONFLICT,
      ErrorCodes.CONFLICT_ERROR,
      true,
    );
  }

  await doc.deleteOne();
  invalidateOrderStatusCache();
}

export async function getOrderStatusUsage(params: {
  id?: string | null;
  slug?: string | null;
}): Promise<{ id: string; slug: string; name: string; count: number }> {
  const doc = params.id
    ? await OrderStatusModel.findById(params.id).lean()
    : params.slug
      ? await OrderStatusModel.findOne({ slug: params.slug }).lean()
      : null;
  if (!doc) throw new NotFoundError("Order status not found");
  const count = (await getLiveUsageCounts([doc.slug])).get(doc.slug) ?? 0;
  return { id: String(doc._id), slug: doc.slug, name: doc.name, count };
}

export async function listOrderStatuses(): Promise<IOrderStatus[]> {
  const docs = await OrderStatusModel.find({})
    .sort({ sort_order: 1, createdAt: 1 })
    .lean();
  const counts = await getLiveUsageCounts(docs.map((d) => d.slug));
  return docs.map((doc) => ({
    ...formatStatusDoc(doc),
    usage_count: counts.get(doc.slug) ?? 0,
  }));
}

// ── Registry payload for the client store (/active endpoint) ──

export async function getRegistryPayload(options?: {
  builtinsOnly?: boolean;
}): Promise<OrderStatusRegistryPayload> {
  if (options?.builtinsOnly) {
    // Safe mode — serve built-ins only so order flows keep functioning.
    const statuses: RegistryStatusConfig[] = BUILTIN_ORDER_STATUSES.map(
      (builtin) => ({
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
      }),
    );
    return {
      statuses,
      transitions: Object.fromEntries(
        Object.entries(BUILTIN_STATUS_TRANSITIONS).map(([slug, targets]) => [
          slug,
          [...targets],
        ]),
      ),
      fallbacks: FALLBACK_TRANSITIONS_BY_ACTS_AS,
      customCount: 0,
      generatedAt: new Date().toISOString(),
    };
  }

  const snapshot = await getOrderStatusSnapshot();
  return {
    statuses: snapshot.statuses,
    transitions: snapshot.transitions,
    fallbacks: FALLBACK_TRANSITIONS_BY_ACTS_AS,
    customCount: snapshot.customCount,
    generatedAt: new Date().toISOString(),
  };
}
