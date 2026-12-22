import mongoose from "mongoose";
import { AdminModel, CustomerModel } from "@/database/models";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  applyStatusVisibility,
  orderStatusVisibilityCondition,
} from "@/features/admin/permission/lib/orderStatusVisibility";
import {
  ORDER_SOURCE_CHANNEL_PREFIX,
  orderManagementQueryKeysName,
} from "@/features/admin/order-management/orders/utils/constant";

// ═══════════════════════════════════════════════════════════════
// ORDER FILTER PIPELINE — single source of truth for "which orders"
// ═══════════════════════════════════════════════════════════════
// Every surface driven by the Order Management filter bar builds its query
// here: the order table (/api/admin/order-management), the status tab counts
// (the orders page server component) and the Order Items dialog
// (/api/admin/order-management/order-items).
//
// Adding a filter therefore means adding it in exactly ONE place — previously
// each surface re-implemented the filter set and they drifted (the Order Items
// dialog silently ignored courierSubmittedAt, search, printStatus, …).
//
// Not handled here (deliberately):
// - courierSuccessRate: needs an external fraud-check API per phone number, so
//   it stays a post-query filter on the caller's side.

export type OrderFilterParams = Record<string, string>;

export interface OrderFilterScope {
  /**
   * Restrict to one assignee — set for admins who lack ORDER_EVERYONE_ALL so
   * they only ever see their own orders.
   */
  restrictToAssignee?: string | null;
  /**
   * `order_status` condition from the ORDER_VIEW_STATUS_* permissions — the
   * statuses this admin may see, assigned to them or not. Null = all.
   */
  statusVisibility?: ReturnType<typeof orderStatusVisibilityCondition>;
  /** The employee filter is honoured for superadmins/masteradmins only. */
  allowEmployeeFilter?: boolean;
  /**
   * Customers matching the search keyword, from resolveSearchCustomerIds.
   * When set, search matches orders by `customer: { $in }` (indexed) instead
   * of joining every order to its customer first. Omit to keep the old join.
   */
  searchCustomerIds?: mongoose.Types.ObjectId[];
}

export interface OrderFilterBuild {
  /** $match + the lookups/matches needed by search, productIds, level, notes */
  stages: any[];
  /** The plain field match only — for callers that need a cheap pre-filter */
  matchStage: Record<string, any>;
  /** True when `customer` has been replaced by the looked-up customer document */
  customerHydrated: boolean;
}

function parseDate(dateStr: string | null | undefined, fallback: Date) {
  if (!dateStr) return fallback;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? fallback : d;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function toObjectIds(value: string): (mongoose.Types.ObjectId | string)[] {
  return value
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .map((id) => {
      try {
        return new mongoose.Types.ObjectId(id);
      } catch {
        return id;
      }
    });
}

/**
 * The Order Source filter mixes OrderSource ids with "channel:<name>" values
 * for synced store orders, which have no order_source and are matched on
 * source_channel instead. Selecting both kinds matches either.
 */
export function buildOrderSourceMatch(
  value: string,
): Record<string, any> | null {
  const values = value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
  const channels = values
    .filter((v) => v.startsWith(ORDER_SOURCE_CHANNEL_PREFIX))
    .map((v) => v.slice(ORDER_SOURCE_CHANNEL_PREFIX.length))
    .filter(Boolean);
  const sourceIds = toObjectIds(
    values.filter((v) => !v.startsWith(ORDER_SOURCE_CHANNEL_PREFIX)).join(","),
  );

  const conditions: Record<string, any>[] = [];
  if (sourceIds.length > 0) {
    conditions.push({
      order_source: sourceIds.length === 1 ? sourceIds[0] : { $in: sourceIds },
    });
  }
  if (channels.length > 0) {
    conditions.push({
      source_channel: channels.length === 1 ? channels[0] : { $in: channels },
    });
  }

  if (conditions.length === 0) return null;
  if (conditions.length === 1) return conditions[0];
  // $and-wrapped so it never collides with the employee filter's $or
  return { $and: [{ $or: conditions }] };
}

/**
 * Normalise the filter params off a request/searchParams into the flat map the
 * builder expects. Keys come from orderManagementQueryKeysName so the client
 * query string and the server stay in lockstep; arrays are joined because every
 * multi-value filter below is comma separated.
 */
export function readOrderFilterParams(
  source:
    | URLSearchParams
    | Record<string, string | string[] | undefined>
    | undefined,
): OrderFilterParams {
  const params: OrderFilterParams = {};
  if (!source) return params;

  const read = (key: string): string | undefined => {
    if (source instanceof URLSearchParams) {
      const value = source.get(key);
      return value === null ? undefined : value;
    }
    const value = source[key];
    if (value === undefined) return undefined;
    return Array.isArray(value) ? value.join(",") : value;
  };

  for (const key of orderManagementQueryKeysName) {
    const value = read(key);
    if (value !== undefined && value !== "") params[key] = value;
  }
  return params;
}

/**
 * Resolve how much of the order collection this admin may see. Mirrors the
 * access control the order table has always applied.
 */
export async function resolveOrderAccessScope(currentUser: {
  _id: string;
  email?: string;
  role?: string;
}): Promise<OrderFilterScope> {
  const isSuperAdmin =
    currentUser.role === "superadmin" || currentUser.role === "masteradmin";

  if (isSuperAdmin) {
    return { allowEmployeeFilter: true, restrictToAssignee: null };
  }

  const admin = await AdminModel.findOne({ email: currentUser.email })
    .select("admin_role")
    .populate({
      path: "admin_role",
      select: "permissions",
      populate: {
        path: "permissions",
        select: "permission_code",
        model: "Permission",
      },
    })
    .lean()
    .exec();

  const codes: string[] = ((admin as any)?.admin_role?.permissions ?? [])
    .map((permission: any) => permission?.permission_code)
    .filter(Boolean);

  const seesEveryone = codes.includes(PERMISSIONS.ORDER.EVERYONE_ALL);

  return {
    // Anyone who sees every order may also filter by employee
    allowEmployeeFilter: seesEveryone,
    restrictToAssignee: seesEveryone
      ? null
      : currentUser._id,
    statusVisibility: orderStatusVisibilityCondition(codes),
  };
}

/** Upper bound on customers a single search keyword may expand to. */
export const SEARCH_CUSTOMER_LIMIT = 5000;

function searchKeywords(query: string) {
  const trimmed = query.trim();
  // Customers are stored with and without the +880 prefix. Strip it before
  // escaping: once escaped, a leading "+" is "\+" and the prefix never matched.
  return {
    keyword: escapeRegex(trimmed),
    normalizedKeyword: escapeRegex(trimmed.replace(/^\+?880/, "")),
  };
}

/** Customer-document conditions the order search has always matched. */
export function buildCustomerSearchFilter(query: string) {
  const { keyword, normalizedKeyword } = searchKeywords(query);
  return {
    $or: [
      { name: { $regex: keyword, $options: "i" } },
      { phone: { $regex: keyword, $options: "i" } },
      { phone: { $regex: normalizedKeyword, $options: "i" } },
      { alternative_phone: { $regex: keyword, $options: "i" } },
      { alternative_phone: { $regex: normalizedKeyword, $options: "i" } },
    ],
  };
}

/**
 * Order-level search match given the customers that already matched: the
 * customer conditions collapse into `customer: { $in }`, the order's own
 * fields (invoice, address) are matched directly.
 */
export function buildOrderSearchMatch(
  query: string,
  customerIds: mongoose.Types.ObjectId[],
) {
  const { keyword } = searchKeywords(query);
  const conditions: Record<string, any>[] = [
    { invoice_id: { $regex: keyword, $options: "i" } },
    { shipping_address: { $regex: keyword, $options: "i" } },
  ];
  if (customerIds.length > 0) {
    conditions.unshift({ customer: { $in: customerIds } });
  }
  return { $or: conditions };
}

/**
 * Searches the customers collection once for the keyword. Previously every
 * matching ORDER was joined to its customer and then regex-filtered, which
 * scanned and joined the whole order collection per search request.
 */
export async function resolveSearchCustomerIds(
  query: string | undefined,
): Promise<mongoose.Types.ObjectId[] | undefined> {
  if (!query?.trim()) return undefined;
  const customers = await CustomerModel.find(buildCustomerSearchFilter(query))
    .select("_id")
    .limit(SEARCH_CUSTOMER_LIMIT)
    .maxTimeMS(10_000)
    .lean();
  if (customers.length === SEARCH_CUSTOMER_LIMIT) {
    console.warn(
      `Order search "${query}" matched ${SEARCH_CUSTOMER_LIMIT}+ customers; results are limited to those`,
    );
  }
  return customers.map((customer) => customer._id as mongoose.Types.ObjectId);
}

/**
 * The plain field filters — everything that can be matched on the order
 * document itself, before any lookup.
 */
export function buildOrderMatchStage(
  params: OrderFilterParams,
  scope: OrderFilterScope = {},
): Record<string, any> {
  const matchStage: any = {};

  // Status tab. "hold_follow_up" is a follow-up-date view of hold, not a status.
  if (params.ref && params.ref !== "all") {
    matchStage.order_status =
      params.ref === "hold_follow_up" ? "hold" : params.ref;
  }

  if (params.paymentStatus && params.paymentStatus !== "all") {
    matchStage.payment_status = params.paymentStatus;
  }

  if (params.duplicateOrder === "true") {
    matchStage.is_duplicate = true;
  }

  if (params.from || params.to) {
    matchStage.createdAt = {};
    if (params.from) matchStage.createdAt.$gte = parseDate(params.from, new Date(0));
    if (params.to) matchStage.createdAt.$lte = parseDate(params.to, new Date());
  }

  // The follow-up window belongs to the Hold Follow Up view only. Leaving that
  // view through the Status dropdown kept the dates in the URL, which silently
  // narrowed every other tab to orders with a follow-up date in the window.
  if (
    params.ref === "hold_follow_up" &&
    (params.holdFollowUpFrom || params.holdFollowUpTo)
  ) {
    matchStage.follow_up_date = {};
    if (params.holdFollowUpFrom)
      matchStage.follow_up_date.$gte = parseDate(
        params.holdFollowUpFrom,
        new Date(0),
      );
    if (params.holdFollowUpTo)
      matchStage.follow_up_date.$lte = parseDate(
        params.holdFollowUpTo,
        new Date(),
      );
  }

  if (params.orderTag) {
    matchStage.order_tag = { $in: toObjectIds(params.orderTag) };
  }

  if (params.orderSource) {
    const sourceMatch = buildOrderSourceMatch(params.orderSource);
    if (sourceMatch) Object.assign(matchStage, sourceMatch);
  }

  if (params.orderCourier && params.orderCourier !== "All Courier") {
    matchStage.courier = params.orderCourier;
  }

  if (params.courierStatus) {
    matchStage.courier_status = { $in: params.courierStatus.split(",") };
  }

  // "Courier Charged": the order carries a courier charge to the shop. Was in
  // the filter bar but never applied, so picking Yes/No changed nothing.
  if (params.courierCharged === "Yes") {
    matchStage.courier_charge_to_me = { $gt: 0 };
  } else if (params.courierCharged === "No") {
    // 0, null and missing
    matchStage.courier_charge_to_me = { $not: { $gt: 0 } };
  }

  // Orders ever pulled back out of a courier, whatever status they sit in now
  if (params.courierUnlinkStatus === "unlinked") {
    matchStage.courier_unlinked = true;
  } else if (params.courierUnlinkStatus === "never_unlinked") {
    matchStage.courier_unlinked = { $ne: true };
  }

  if (params.district && params.district !== "All District") {
    matchStage.district = { $regex: params.district, $options: "i" };
  }

  if (params.thana) {
    matchStage.thana = { $regex: params.thana, $options: "i" };
  }

  if (params.printStatus) {
    if (params.printStatus === "printed") {
      matchStage.is_printed = true;
    } else if (params.printStatus === "not_printed") {
      // includes false, null and missing
      matchStage.is_printed = { $ne: true };
    }
  }

  if (params.orderAmountMin || params.orderAmountMax) {
    const grandTotal: any = {};
    const min = parseFloat(params.orderAmountMin || "");
    const max = parseFloat(params.orderAmountMax || "");
    if (!isNaN(min)) grandTotal.$gte = min;
    if (!isNaN(max)) grandTotal.$lte = max;
    if (Object.keys(grandTotal).length > 0) matchStage.grand_total = grandTotal;
  }

  if (params.orderStatusAddedAtFrom || params.orderStatusAddedAtTo) {
    matchStage.order_status_added_at = {};
    if (params.orderStatusAddedAtFrom)
      matchStage.order_status_added_at.$gte = parseDate(
        params.orderStatusAddedAtFrom,
        new Date(0),
      );
    if (params.orderStatusAddedAtTo)
      matchStage.order_status_added_at.$lte = parseDate(
        params.orderStatusAddedAtTo,
        new Date(),
      );
  }

  if (params.confirmedAtFrom || params.confirmedAtTo) {
    matchStage.confirmed_at = {};
    if (params.confirmedAtFrom)
      matchStage.confirmed_at.$gte = parseDate(
        params.confirmedAtFrom,
        new Date(0),
      );
    if (params.confirmedAtTo)
      matchStage.confirmed_at.$lte = parseDate(
        params.confirmedAtTo,
        new Date(),
      );
  }

  if (params.courierSubmittedAtFrom || params.courierSubmittedAtTo) {
    matchStage.courier_submitted_at = {
      $gte: parseDate(params.courierSubmittedAtFrom, new Date(0)),
      $lte: parseDate(params.courierSubmittedAtTo, new Date()),
    };
  }

  // Progress: has the order been touched since it was created, and how recently
  if (params.progressStatus && params.progressStatus !== "all") {
    const tenHoursAgo = new Date(Date.now() - 10 * 60 * 60 * 1000);
    const createdString = {
      $dateToString: { format: "%Y-%m-%d %H:%M:%S", date: "$createdAt" },
    };
    const updatedString = {
      $dateToString: { format: "%Y-%m-%d %H:%M:%S", date: "$updatedAt" },
    };

    if (params.progressStatus === "need-action") {
      matchStage.$expr = { $eq: [createdString, updatedString] };
    } else if (params.progressStatus === "normal") {
      matchStage.$expr = {
        $and: [
          { $ne: [createdString, updatedString] },
          { $gte: ["$updatedAt", tenHoursAgo] },
        ],
      };
    } else if (params.progressStatus === "poor") {
      matchStage.$expr = {
        $and: [
          { $ne: [createdString, updatedString] },
          { $lt: ["$updatedAt", tenHoursAgo] },
        ],
      };
    }
  }

  // Facebook ad tracking
  const facebookFilters: Array<[string, string | undefined]> = [
    ["facebook_tracking.ad_account_id", params.fbAdAccountId],
    ["facebook_tracking.campaign_id", params.fbCampaignId],
    ["facebook_tracking.adset_id", params.fbAdsetId],
    ["facebook_tracking.ad_id", params.fbAdId],
  ];
  for (const [field, value] of facebookFilters) {
    if (value) matchStage[field] = { $regex: value, $options: "i" };
  }

  // 🎁 SPIN & WIN REWARD FILTER
  // Lets the admin isolate reward-assisted orders, optionally narrowed
  // to discount rewards vs free-product rewards.
  if (params.rewardType && params.rewardType !== "all") {
    if (params.rewardType === "normal") {
      matchStage.has_spin_reward = { $ne: true };
    } else if (params.rewardType === "spin_and_win") {
      matchStage.has_spin_reward = true;
    } else if (params.rewardType === "spin_discount") {
      matchStage.has_spin_reward = true;
      matchStage["spin_reward.reward_type"] = {
        $in: ["percentage", "fixed", "free_shipping"],
      };
    } else if (params.rewardType === "spin_free_product") {
      matchStage.has_spin_reward = true;
      matchStage["spin_reward.reward_type"] = "free_product";
    }
  }

  // Sell type (bump vs cross-sell orders)
  if (params.sellType && params.sellType !== "all") {
    if (params.sellType === "bump") {
      matchStage.is_bump_order = true;
    } else if (params.sellType === "cross") {
      matchStage.has_additional_products = true;
      matchStage.sale_type = { $in: ["cs_sell", "ts_sell"] };
    }
  }

  // Employee filter — superadmins only
  if (scope.allowEmployeeFilter && params.employee) {
    if (params.employee === "unassigned") {
      matchStage.$or = [
        { assigned_to: { $exists: false } },
        { assigned_to: null },
      ];
    } else if (params.employee !== "All Employee") {
      const employeeIds = toObjectIds(params.employee);
      matchStage.assigned_to =
        employeeIds.length > 1 ? { $in: employeeIds } : employeeIds[0];
    }
  }

  // Access control always wins over the employee filter
  if (scope.restrictToAssignee) {
    matchStage.assigned_to = new mongoose.Types.ObjectId(
      scope.restrictToAssignee,
    );
  }

  // Status visibility narrows the tab / status filter, never widens it
  if (scope.statusVisibility) {
    matchStage.order_status = applyStatusVisibility(
      matchStage.order_status,
      scope.statusVisibility,
    );
  }

  return matchStage;
}

/**
 * The full order-selection pipeline: the field match plus the lookups the
 * remaining filters need (customer search, product variants, customer level,
 * staff notes). Callers append their own projection/pagination/joins.
 */
export function buildOrderFilterStages(
  params: OrderFilterParams,
  scope: OrderFilterScope = {},
): OrderFilterBuild {
  const matchStage = buildOrderMatchStage(params, scope);
  const stages: any[] = [];

  if (Object.keys(matchStage).length > 0) {
    stages.push({ $match: matchStage });
  }

  // Search with pre-resolved customers needs no join at all
  const searchByCustomerIds = Boolean(
    params.query && scope.searchCustomerIds,
  );
  if (searchByCustomerIds) {
    // Adjacent to the field $match, so MongoDB merges the two into one
    stages.push({
      $match: buildOrderSearchMatch(params.query, scope.searchCustomerIds!),
    });
  }

  // Legacy search and customer level both read the customer document
  const customerHydrated = Boolean(
    (params.query && !searchByCustomerIds) || params.customerLevel,
  );

  if (customerHydrated) {
    stages.push(
      {
        $lookup: {
          from: "customers",
          localField: "customer",
          foreignField: "_id",
          as: "customer",
          pipeline: [
            {
              $project: {
                name: 1,
                phone: 1,
                alternative_phone: 1,
                total_completed_order: 1,
                cancelled_orders: 1,
              },
            },
          ],
        },
      },
      { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },
    );
  }

  if (params.query && !searchByCustomerIds) {
    const { keyword, normalizedKeyword } = searchKeywords(params.query);

    stages.push({
      $match: {
        $or: [
          { "customer.name": { $regex: keyword, $options: "i" } },
          { "customer.phone": { $regex: keyword, $options: "i" } },
          { "customer.phone": { $regex: normalizedKeyword, $options: "i" } },
          { "customer.alternative_phone": { $regex: keyword, $options: "i" } },
          {
            "customer.alternative_phone": {
              $regex: normalizedKeyword,
              $options: "i",
            },
          },
          { invoice_id: { $regex: keyword, $options: "i" } },
          { shipping_address: { $regex: keyword, $options: "i" } },
        ],
      },
    });
  }

  // productIds carries variant ids, matched against the order's items
  if (params.productIds) {
    const variantIds = toObjectIds(params.productIds);
    stages.push(
      {
        $lookup: {
          from: "orderitems",
          localField: "_id",
          foreignField: "order_id",
          as: "filter_items",
          pipeline: [{ $project: { product_variant_id: 1 } }],
        },
      },
      { $match: { "filter_items.product_variant_id": { $in: variantIds } } },
      { $project: { filter_items: 0 } },
    );
  }

  if (params.customerLevel && params.customerLevel !== "all") {
    const level = parseInt(params.customerLevel);

    if (!customerHydrated) {
      stages.push(
        {
          $lookup: {
            from: "customers",
            localField: "customer",
            foreignField: "_id",
            as: "customer",
            pipeline: [
              { $project: { total_completed_order: 1, cancelled_orders: 1 } },
            ],
          },
        },
        { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } },
      );
    }

    const completed = { $ifNull: ["$customer.total_completed_order", 0] };
    const cancelled = { $ifNull: ["$customer.cancelled_orders", 0] };

    stages.push({
      $addFields: {
        customer_level: {
          $cond: [
            {
              $and: [{ $eq: [completed, 0] }, { $gte: [cancelled, 3] }],
            },
            -1, // Fraud
            {
              $cond: [
                { $gte: [completed, 11] },
                4, // Platinum
                {
                  $cond: [
                    { $gte: [completed, 6] },
                    3, // Gold
                    {
                      $cond: [
                        {
                          $and: [
                            { $gte: [completed, 2] },
                            { $lte: [completed, 5] },
                          ],
                        },
                        2, // Silver
                        { $cond: [{ $eq: [completed, 1] }, 1, 0] },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      },
    });

    if (!isNaN(level)) {
      stages.push({ $match: { customer_level: level } });
    }
  }

  // Orders that received a staff note inside the given window
  if (params.noteAddedAtFrom || params.noteAddedAtTo) {
    stages.push(
      {
        $lookup: {
          from: "ordernotes",
          let: { orderId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ["$order_id", "$$orderId"] },
                note_type: "staff_note",
                status: "active",
                createdAt: {
                  $gte: parseDate(params.noteAddedAtFrom, new Date(0)),
                  $lte: parseDate(params.noteAddedAtTo, new Date()),
                },
              },
            },
            { $limit: 1 },
          ],
          as: "has_staff_note_in_range",
        },
      },
      { $match: { $expr: { $gt: [{ $size: "$has_staff_note_in_range" }, 0] } } },
      { $project: { has_staff_note_in_range: 0 } },
    );
  }

  return { stages, matchStage, customerHydrated };
}

// ═══════════════════════════════════════════════════════════════
// STATUS TAB COUNTS
// ═══════════════════════════════════════════════════════════════
// The tabs must count exactly what the table lists, so they use the table's
// filter with only the tab itself (and paging) removed. They used to fall back
// to the last 30 days when no date range was picked while the table showed
// every order, e.g. "In Courier (1)" over 100+ rows.

/** Keys that select a tab or a page, not a set of orders. */
const NON_COUNT_KEYS = [
  "ref",
  "page",
  "limit",
  // Only meaningful inside the Hold Follow Up view (see buildOrderMatchStage)
  "holdFollowUpFrom",
  "holdFollowUpTo",
];

/** The table's filter params with the tab and paging removed. */
export function statusCountParams(params: OrderFilterParams): OrderFilterParams {
  const counted = { ...params };
  for (const key of NON_COUNT_KEYS) delete counted[key];
  return counted;
}

/** Existing indexes that hold every field a cheap status count reads. */
export const STATUS_COUNT_INDEX = { order_status: 1, createdAt: -1 } as const;
export const ASSIGNEE_STATUS_COUNT_INDEX = {
  assigned_to: 1,
  order_status: 1,
  createdAt: -1,
} as const;

/**
 * The index that answers a status count from index keys alone (a covered scan,
 * no order document is read), or null when the filter needs other fields.
 *
 * Covers the usual tab browsing: no filter, a date range, and an assignee
 * (access restriction or the employee filter). Without the hint MongoDB picks
 * the createdAt index and reads every matching order document to group it,
 * the whole collection when no date range is set.
 */
export function statusCountIndexHint(
  stages: any[],
): Record<string, 1 | -1> | null {
  if (stages.length > 1) return null; // lookups or extra matches
  const match: Record<string, any> = stages[0]?.$match ?? {};
  // order_status (status visibility) is a key of both indexes, so the scan
  // stays covered
  for (const key of Object.keys(match)) {
    if (key !== "createdAt" && key !== "assigned_to" && key !== "order_status")
      return null;
  }
  return "assigned_to" in match
    ? { ...ASSIGNEE_STATUS_COUNT_INDEX }
    : { ...STATUS_COUNT_INDEX };
}

/** `[{ order_status, count }]` per status, for the tab buttons. */
export function statusCountStages(): any[] {
  return [
    { $group: { _id: "$order_status", count: { $sum: 1 } } },
    { $project: { _id: 0, order_status: "$_id", count: 1 } },
  ];
}
