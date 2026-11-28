"use server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import mongoose from "mongoose";
import {
  IDistrictOrderCount,
  IEmployeeOrderCount,
  ICourierStatusCount,
} from "../types";
import { allCourierStatus } from "../utils/constant";
import { getServerAuthSession } from "@/lib/authOptions";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { resolveOrderAccessScope } from "../server/orderFilterPipeline";
import { applyStatusVisibility } from "@/features/admin/permission/lib/orderStatusVisibility";

/**
 * Applies the same access scope as the orders table to the summary modals
 * (Order Sources, Employee Orders, District Orders, Courier Statuses,
 * Previous Status). Admins without ORDER_EVERYONE_ALL only ever see counts
 * for orders assigned to them — any `employee` param from the client is
 * overridden so it can't be used to widen the scope. Orders in statuses the
 * admin may not see (ORDER_VIEW_STATUS_*) are left out via
 * `limitToVisibleStatuses`.
 */
async function scopeParamsToCurrentUser(
  params: Record<string, string | undefined>,
): Promise<{
  params: Record<string, string | undefined>;
  limitToVisibleStatuses: (match: Record<string, any>) => void;
}> {
  const session = await getServerAuthSession();
  if (!session?.user?._id) {
    throw new Error("Unauthorized");
  }
  if (!(await hasPermission(PERMISSIONS.ORDER.ALL))) {
    throw new Error("You do not have permission to view order summaries");
  }

  const scope = await resolveOrderAccessScope({
    _id: session.user._id,
    email: session.user.email ?? undefined,
    role: session.user.role,
  });

  const limitToVisibleStatuses = (match: Record<string, any>) => {
    if (!scope.statusVisibility) return;
    match.order_status = applyStatusVisibility(
      match.order_status,
      scope.statusVisibility,
    );
  };

  return {
    params: scope.restrictToAssignee
      ? { ...params, employee: String(scope.restrictToAssignee) }
      : params,
    limitToVisibleStatuses,
  };
}

export const getOrderSourcesCount = async (
  queryString?: string | Record<string, any>
) => {
  await connectToDatabase();

  // Normalize query params
  let params: Record<string, string | undefined> = {};
  if (typeof queryString === "string") {
    const sp = new URLSearchParams(queryString);
    sp.forEach((v, k) => (params[k] = v));
  } else if (queryString && typeof queryString === "object") {
    params = { ...(queryString as Record<string, any>) };
  }
  const scoped = await scopeParamsToCurrentUser(params);
  params = scoped.params;

  // Get all active order sources
  const orderSources = await OrderSourceModel.find({
    is_active: { $ne: false },
  })
    .lean()
    .exec();

  const cleanedOrderSources = orderSources.map((source) => {
    const cleanedSource = { ...source } as any;
    if (cleanedSource._id) cleanedSource._id = cleanedSource._id.toString();
    return cleanedSource;
  });

  const sourceIds = cleanedOrderSources.map((s) => s._id).filter(Boolean);

  // Build match conditions from query params
  const match: Record<string, any> = {};

  // Date range
  if (params.from || params.to) {
    const from = params.from
      ? new Date(decodeURIComponent(params.from))
      : new Date(0);
    const to = params.to ? new Date(decodeURIComponent(params.to)) : new Date();
    match.createdAt = { $gte: from, $lte: to };
  }

  // Duplicate orders
  // Duplicate orders: only filter when true; when false or absent include all
  if (params.duplicateOrder === "true") {
    match.is_duplicate = true;
  }

  // District filter
  if (params.district && params.district !== "All District") {
    match.district = { $regex: params.district, $options: "i" };
  }

  // Thana filter
  if (params.thana) {
    match.thana = { $regex: params.thana, $options: "i" };
  }

  // Order status added at filter
  if (params.orderStatusAddedAtFrom || params.orderStatusAddedAtTo) {
    match.order_status_added_at = {};
    if (params.orderStatusAddedAtFrom) {
      match.order_status_added_at.$gte = new Date(
        decodeURIComponent(String(params.orderStatusAddedAtFrom))
      );
    }
    if (params.orderStatusAddedAtTo) {
      match.order_status_added_at.$lte = new Date(
        decodeURIComponent(String(params.orderStatusAddedAtTo))
      );
    }
  }

  // Employee filter: support single id, comma-separated ids, or 'unassigned'
  if (params.employee) {
    const empParam = String(params.employee);
    if (empParam === "unassigned") {
      match.$or = match.$or || [];
      match.$or.push(
        { assigned_to: { $exists: false } },
        { assigned_to: null }
      );
    } else if (empParam.includes(",")) {
      const ids = empParam
        .split(",")
        .map((id) => id.trim())
        .map((id) => {
          try {
            return new mongoose.Types.ObjectId(id);
          } catch {
            return id;
          }
        });
      match.assigned_to = { $in: ids };
    } else {
      try {
        match.assigned_to = new mongoose.Types.ObjectId(empParam);
      } catch {
        match.assigned_to = empParam;
      }
    }
  }

  // Courier status (comma separated)
  if (params.courierStatus) {
    const arr = String(params.courierStatus)
      .split(",")
      .map((s) => s.trim());
    match.courier_status = { $in: arr };
  }

  // Order amount filters
  if (params.orderAmountMin || params.orderAmountMax) {
    match.grand_total = {};
    if (params.orderAmountMin) {
      const minAmount = parseFloat(String(params.orderAmountMin));
      if (!isNaN(minAmount)) match.grand_total.$gte = minAmount;
    }
    if (params.orderAmountMax) {
      const maxAmount = parseFloat(String(params.orderAmountMax));
      if (!isNaN(maxAmount)) match.grand_total.$lte = maxAmount;
    }
  }

  // Progress status filter
  if (params.progressStatus && params.progressStatus !== "all") {
    const now = new Date();
    const currentTime = now.getTime();
    const tenHoursAgo = new Date(currentTime - 10 * 60 * 60 * 1000);

    if (params.progressStatus === "need-action") {
      match.$expr = {
        $eq: [
          {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$createdAt",
            },
          },
          {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$updatedAt",
            },
          },
        ],
      };
    } else if (params.progressStatus === "normal") {
      match.$expr = {
        $and: [
          {
            $ne: [
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$createdAt",
                },
              },
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$updatedAt",
                },
              },
            ],
          },
          { $gte: ["$updatedAt", tenHoursAgo] },
        ],
      };
    } else if (params.progressStatus === "poor") {
      match.$expr = {
        $and: [
          {
            $ne: [
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$createdAt",
                },
              },
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$updatedAt",
                },
              },
            ],
          },
          { $lt: ["$updatedAt", tenHoursAgo] },
        ],
      };
    }
  }

  // Print status filter
  if (params.printStatus) {
    if (params.printStatus === "printed") {
      match.is_printed = true;
    } else if (params.printStatus === "not_printed") {
      match.is_printed = { $ne: true };
    }
    // 'all' or other values mean no filter
  }

  // Courier filter (orderCourier) - support single or comma-separated, ignore 'All Courier' or 'all', case-insensitive
  if (
    params.orderCourier &&
    params.orderCourier !== "All Courier" &&
    params.orderCourier !== "all"
  ) {
    const arr = String(params.orderCourier)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (arr.length === 1) {
      const escapeRegExp = (s: string) =>
        s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
      match.courier = { $regex: new RegExp(`^${escapeRegExp(arr[0])}$`, "i") };
    } else if (arr.length > 1) {
      const escapeRegExp = (s: string) =>
        s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
      match.courier = {
        $in: arr.map((t) => new RegExp(`^${escapeRegExp(t)}$`, "i")),
      };
    }
  }

  // Payment status
  if (params.paymentStatus && params.paymentStatus !== "all") {
    match.payment_status = params.paymentStatus;
  }

  // Order tag (support comma-separated, convert to ObjectId)
  if (params.orderTag && params.orderTag !== "all") {
    const tags =
      typeof params.orderTag === "string"
        ? params.orderTag.split(",")
        : (params.orderTag as any[]);
    const cleaned = (tags || [])
      .map((t: any) => String(t).trim())
      .filter((t: string) => t.length > 0);
    if (cleaned.length > 0) {
      match.order_tag = {
        $in: cleaned.map((t: string) => {
          try {
            return new mongoose.Types.ObjectId(t);
          } catch {
            return t;
          }
        }),
      };
    }
  }

  // 'ref' param maps to order_status filter (e.g. ref=in_courier)
  if (params.ref && params.ref !== "all") {
    const refs = String(params.ref)
      .split(",")
      .map((s) => s.trim());
    if (refs.length === 1) {
      match.order_status = refs[0];
    } else {
      match.order_status = { $in: refs };
    }
  }

  // If we have source ids, restrict to those sources
  // If `orderSource` param provided, respect it (single id or comma-separated)
  if (params.orderSource) {
    const src = String(params.orderSource);
    const srcArr = src
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const mapped = srcArr.map((id) => {
      try {
        return new mongoose.Types.ObjectId(id);
      } catch {
        return id;
      }
    });
    if (mapped.length === 1) {
      match.order_source = mapped[0];
    } else if (mapped.length > 1) {
      match.order_source = { $in: mapped };
    }
  } else if (sourceIds.length > 0) {
    match.order_source = {
      $in: sourceIds
        .filter((id) => id)
        .map((id) => {
          try {
            return new mongoose.Types.ObjectId(id);
          } catch {
            return id;
          }
        }),
    };
  }

  scoped.limitToVisibleStatuses(match);

  // Aggregation to count orders per source respecting filters
  const pipeline: any[] = [];

  // PRODUCT VARIANT filter (if productIds provided - now contains variant IDs)
  const productFilterStages: any[] = [];
  if (params.productIds) {
    const variantIds = (
      typeof params.productIds === "string"
        ? params.productIds.split(",")
        : (params.productIds as string[])
    )
      .map((id) => id.trim())
      .filter(Boolean)
      .map((id) => {
        try {
          return new mongoose.Types.ObjectId(id);
        } catch {
          return id;
        }
      });

    if (variantIds.length > 0) {
      // Direct lookup and match by variant_id (more efficient)
      productFilterStages.push(
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "order_id",
            as: "items",
          },
        },
        {
          $match: {
            "items.product_variant_id": { $in: variantIds },
          },
        },
        {
          $project: {
            items: 0,
          },
        }
      );
    }
  }

  // NOTE filter (if noteAddedAtFrom/noteAddedAtTo provided)
  const noteFilterStages: any[] = [];
  if (params.noteAddedAtFrom || params.noteAddedAtTo) {
    const noteFrom = params.noteAddedAtFrom
      ? new Date(decodeURIComponent(String(params.noteAddedAtFrom)))
      : new Date(0);
    const noteTo = params.noteAddedAtTo
      ? new Date(decodeURIComponent(String(params.noteAddedAtTo)))
      : new Date();

    noteFilterStages.push(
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
                  $gte: noteFrom,
                  $lte: noteTo,
                },
              },
            },
            { $limit: 1 },
          ],
          as: "has_staff_note_in_range",
        },
      },
      {
        $match: {
          $expr: { $gt: [{ $size: "$has_staff_note_in_range" }, 0] },
        },
      },
      { $project: { has_staff_note_in_range: 0 } }
    );
  }

  if (params.customerLevel && params.customerLevel !== "all") {
    // Apply base match first
    pipeline.push({ $match: match });

    if (productFilterStages.length) pipeline.push(...productFilterStages);

    // Lookup minimal customer fields to compute customer level
    pipeline.push({
      $lookup: {
        from: "customers",
        localField: "customer",
        foreignField: "_id",
        as: "customer",
        pipeline: [
          { $project: { total_completed_order: 1, cancelled_orders: 1 } },
        ],
      },
    });
    if (noteFilterStages.length) pipeline.push(...noteFilterStages);

    pipeline.push({
      $unwind: { path: "$customer", preserveNullAndEmptyArrays: true },
    });

    pipeline.push({
      $addFields: {
        customer_level: {
          $cond: [
            {
              $and: [
                {
                  $eq: [{ $ifNull: ["$customer.total_completed_order", 0] }, 0],
                },
                { $gte: [{ $ifNull: ["$customer.cancelled_orders", 0] }, 3] },
              ],
            },
            -1,
            {
              $cond: [
                {
                  $gte: [
                    { $ifNull: ["$customer.total_completed_order", 0] },
                    11,
                  ],
                },
                4,
                {
                  $cond: [
                    {
                      $gte: [
                        { $ifNull: ["$customer.total_completed_order", 0] },
                        6,
                      ],
                    },
                    3,
                    {
                      $cond: [
                        {
                          $and: [
                            {
                              $gte: [
                                {
                                  $ifNull: [
                                    "$customer.total_completed_order",
                                    0,
                                  ],
                                },
                                2,
                              ],
                            },
                            {
                              $lte: [
                                {
                                  $ifNull: [
                                    "$customer.total_completed_order",
                                    0,
                                  ],
                                },
                                5,
                              ],
                            },
                          ],
                        },
                        2,
                        {
                          $cond: [
                            {
                              $eq: [
                                {
                                  $ifNull: [
                                    "$customer.total_completed_order",
                                    0,
                                  ],
                                },
                                1,
                              ],
                            },
                            1,
                            0,
                          ],
                        },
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

    const level = parseInt(String(params.customerLevel));
    if (!isNaN(level)) {
      pipeline.push({ $match: { customer_level: level } });
    }

    pipeline.push({ $group: { _id: "$order_source", count: { $sum: 1 } } });
  } else {
    pipeline.push({ $match: match });

    if (productFilterStages.length) pipeline.push(...productFilterStages);
    if (noteFilterStages.length) pipeline.push(...noteFilterStages);
    pipeline.push({ $group: { _id: "$order_source", count: { $sum: 1 } } });
  }

  const orderCounts = await OrderModel.aggregate(pipeline).exec();

  // Debug: compute total matched orders without restricting by order_source
  try {
    const matchWithoutSource = { ...match };
    delete matchWithoutSource.order_source;
    const totalMatched = await OrderModel.countDocuments(
      matchWithoutSource
    ).exec();
    const withoutSourceCount = await OrderModel.countDocuments({
      ...matchWithoutSource,
      $or: [{ order_source: null }, { order_source: { $exists: false } }],
    }).exec();
  } catch (e) {
    console.warn("getOrderSourcesCount - debug count failed:", e);
  }

  const countMap = new Map<string, number>();
  orderCounts.forEach((item: any) => {
    if (item._id) countMap.set(String(item._id), item.count);
  });

  const result = cleanedOrderSources.map((source) => ({
    id: source._id,
    name: source.name,
    description: source.description,
    is_active: source.is_active,
    is_default: source.is_default,
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
    count: countMap.get(source._id) || 0,
  }));

  return result;
};

export const getEmployeeOrderCount = async (
  queryString?: string | Record<string, any>
): Promise<IEmployeeOrderCount[]> => {
  await connectToDatabase();

  // Normalize query params
  let params: Record<string, string | undefined> = {};
  if (typeof queryString === "string") {
    const sp = new URLSearchParams(queryString);
    sp.forEach((v, k) => (params[k] = v));
  } else if (queryString && typeof queryString === "object") {
    params = { ...(queryString as Record<string, any>) };
  }
  const scoped = await scopeParamsToCurrentUser(params);
  params = scoped.params;

  // Build match conditions from query params
  const match: Record<string, any> = {
    assigned_to: { $exists: true, $ne: null }, // Only count orders with assigned employee
  };

  // Employee filter: support single id, comma-separated ids, or 'unassigned'
  // If employee is provided, override the base assigned_to condition
  if (params.employee) {
    const empParam = String(params.employee);
    if (empParam === "unassigned") {
      // For "unassigned", we don't want to show any employees in the distribution
      // So return empty array since this modal shows employee distribution
      return [];
    } else if (empParam.includes(",")) {
      const ids = empParam
        .split(",")
        .map((id) => id.trim())
        .map((id) => {
          try {
            return new mongoose.Types.ObjectId(id);
          } catch {
            return id;
          }
        });
      match.assigned_to = { $in: ids };
    } else {
      try {
        match.assigned_to = new mongoose.Types.ObjectId(empParam);
      } catch {
        match.assigned_to = empParam;
      }
    }
  }

  // Date range
  if (params.from || params.to) {
    const from = params.from
      ? new Date(decodeURIComponent(params.from))
      : new Date(0);
    const to = params.to ? new Date(decodeURIComponent(params.to)) : new Date();
    match.createdAt = { $gte: from, $lte: to };
  }

  // Duplicate orders
  if (params.duplicateOrder === "true") {
    match.is_duplicate = true;
  }

  // District filter
  if (params.district && params.district !== "All District") {
    match.district = { $regex: params.district, $options: "i" };
  }

  // Thana filter
  if (params.thana) {
    match.thana = { $regex: params.thana, $options: "i" };
  }

  // Order status added at filter
  if (params.orderStatusAddedAtFrom || params.orderStatusAddedAtTo) {
    match.order_status_added_at = {};
    if (params.orderStatusAddedAtFrom) {
      match.order_status_added_at.$gte = new Date(
        decodeURIComponent(String(params.orderStatusAddedAtFrom))
      );
    }
    if (params.orderStatusAddedAtTo) {
      match.order_status_added_at.$lte = new Date(
        decodeURIComponent(String(params.orderStatusAddedAtTo))
      );
    }
  }

  // Courier status (comma separated)
  if (params.courierStatus) {
    const arr = String(params.courierStatus)
      .split(",")
      .map((s) => s.trim());
    match.courier_status = { $in: arr };
  }

  // Order amount filters
  if (params.orderAmountMin || params.orderAmountMax) {
    match.grand_total = {};
    if (params.orderAmountMin) {
      const minAmount = parseFloat(String(params.orderAmountMin));
      if (!isNaN(minAmount)) match.grand_total.$gte = minAmount;
    }
    if (params.orderAmountMax) {
      const maxAmount = parseFloat(String(params.orderAmountMax));
      if (!isNaN(maxAmount)) match.grand_total.$lte = maxAmount;
    }
  }

  // Progress status filter
  if (params.progressStatus && params.progressStatus !== "all") {
    const now = new Date();
    const currentTime = now.getTime();
    const tenHoursAgo = new Date(currentTime - 10 * 60 * 60 * 1000);

    if (params.progressStatus === "need-action") {
      match.$expr = {
        $eq: [
          {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$createdAt",
            },
          },
          {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$updatedAt",
            },
          },
        ],
      };
    } else if (params.progressStatus === "normal") {
      match.$expr = {
        $and: [
          {
            $ne: [
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$createdAt",
                },
              },
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$updatedAt",
                },
              },
            ],
          },
          { $gte: ["$updatedAt", tenHoursAgo] },
        ],
      };
    } else if (params.progressStatus === "poor") {
      match.$expr = {
        $and: [
          {
            $ne: [
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$createdAt",
                },
              },
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$updatedAt",
                },
              },
            ],
          },
          { $lt: ["$updatedAt", tenHoursAgo] },
        ],
      };
    }
  }

  // Print status filter
  if (params.printStatus) {
    if (params.printStatus === "printed") {
      match.is_printed = true;
    } else if (params.printStatus === "not_printed") {
      match.is_printed = { $ne: true };
    }
  }

  // Courier filter (orderCourier)
  if (
    params.orderCourier &&
    params.orderCourier !== "All Courier" &&
    params.orderCourier !== "all"
  ) {
    const arr = String(params.orderCourier)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (arr.length === 1) {
      const escapeRegExp = (s: string) =>
        s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
      match.courier = { $regex: new RegExp(`^${escapeRegExp(arr[0])}$`, "i") };
    } else if (arr.length > 1) {
      const escapeRegExp = (s: string) =>
        s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
      match.courier = {
        $in: arr.map((t) => new RegExp(`^${escapeRegExp(t)}$`, "i")),
      };
    }
  }

  // Payment status
  if (params.paymentStatus && params.paymentStatus !== "all") {
    match.payment_status = params.paymentStatus;
  }

  // Order tag - convert to ObjectId
  if (params.orderTag && params.orderTag !== "all") {
    const tags =
      typeof params.orderTag === "string"
        ? params.orderTag.split(",")
        : (params.orderTag as any[]);
    const cleaned = (tags || [])
      .map((t: any) => String(t).trim())
      .filter((t: string) => t.length > 0);
    if (cleaned.length > 0) {
      match.order_tag = {
        $in: cleaned.map((t: string) => {
          try {
            return new mongoose.Types.ObjectId(t);
          } catch {
            return t;
          }
        }),
      };
    }
  }

  // 'ref' param maps to order_status filter
  if (params.ref && params.ref !== "all") {
    const refs = String(params.ref)
      .split(",")
      .map((s) => s.trim());
    if (refs.length === 1) {
      match.order_status = refs[0];
    } else {
      match.order_status = { $in: refs };
    }
  }

  // Order source filter
  if (params.orderSource) {
    const src = String(params.orderSource);
    const srcArr = src
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const mapped = srcArr.map((id) => {
      try {
        return new mongoose.Types.ObjectId(id);
      } catch {
        return id;
      }
    });
    if (mapped.length === 1) {
      match.order_source = mapped[0];
    } else if (mapped.length > 1) {
      match.order_source = { $in: mapped };
    }
  }

  scoped.limitToVisibleStatuses(match);

  try {
    // Option 1: Using Aggregation Pipeline (Recommended)
    const employeeOrderCounts = await OrderModel.aggregate([
      {
        $match: match,
      },
      {
        $group: {
          _id: "$assigned_to",
          orderCount: { $sum: 1 },
          assignedAt: { $max: "$assigned_at" }, // Get latest assignment date
        },
      },
      {
        $lookup: {
          from: "admins", // MongoDB collection name for admins
          localField: "_id",
          foreignField: "_id",
          as: "employee",
        },
      },
      {
        $unwind: {
          path: "$employee",
          preserveNullAndEmptyArrays: true, // Include even if employee not found
        },
      },
      {
        $project: {
          _id: 0,
          employeeId: "$_id",
          employeeName: {
            $ifNull: ["$employee.name", "Unknown Employee"],
          },
          employeeEmail: {
            $ifNull: ["$employee.email", "N/A"],
          },
          employeeImage: "$employee.image",
          orderCount: 1,
          assignedAt: 1,
        },
      },
      {
        $sort: { orderCount: -1 }, // Sort by highest order count first
      },
    ]);

    return JSON.parse(JSON.stringify(employeeOrderCounts));
  } catch (error) {
    console.error("Error fetching employee order counts:", error);
    throw new Error("Failed to fetch employee order counts");
  }
};

export const getOrdersByLocation = async (
  queryString?: string | Record<string, any>
): Promise<IDistrictOrderCount[]> => {
  await connectToDatabase();

  // Normalize query params
  let params: Record<string, string | undefined> = {};
  if (typeof queryString === "string") {
    const sp = new URLSearchParams(queryString);
    sp.forEach((v, k) => (params[k] = v));
  } else if (queryString && typeof queryString === "object") {
    params = { ...(queryString as Record<string, any>) };
  }
  const scoped = await scopeParamsToCurrentUser(params);
  params = scoped.params;

  // Build match conditions from query params
  const match: Record<string, any> = {
    district: { $exists: true, $ne: null }, // Only count orders with district
  };

  // Date range
  if (params.from || params.to) {
    const from = params.from
      ? new Date(decodeURIComponent(params.from))
      : new Date(0);
    const to = params.to ? new Date(decodeURIComponent(params.to)) : new Date();
    match.createdAt = { $gte: from, $lte: to };
  }

  // Duplicate orders
  if (params.duplicateOrder === "true") {
    match.is_duplicate = true;
  }

  // District filter - note: when filtering by specific district, we still show that district
  if (params.district && params.district !== "All District") {
    match.district = { $regex: params.district, $options: "i" };
  }

  // Thana filter
  if (params.thana) {
    match.thana = { $regex: params.thana, $options: "i" };
  }

  // Order status added at filter
  if (params.orderStatusAddedAtFrom || params.orderStatusAddedAtTo) {
    match.order_status_added_at = {};
    if (params.orderStatusAddedAtFrom) {
      match.order_status_added_at.$gte = new Date(
        decodeURIComponent(String(params.orderStatusAddedAtFrom))
      );
    }
    if (params.orderStatusAddedAtTo) {
      match.order_status_added_at.$lte = new Date(
        decodeURIComponent(String(params.orderStatusAddedAtTo))
      );
    }
  }

  // Employee filter: support single id, comma-separated ids, or 'unassigned'
  if (params.employee) {
    const empParam = String(params.employee);
    if (empParam === "unassigned") {
      match.$or = match.$or || [];
      match.$or.push(
        { assigned_to: { $exists: false } },
        { assigned_to: null }
      );
    } else if (empParam.includes(",")) {
      const ids = empParam
        .split(",")
        .map((id) => id.trim())
        .map((id) => {
          try {
            return new mongoose.Types.ObjectId(id);
          } catch {
            return id;
          }
        });
      match.assigned_to = { $in: ids };
    } else {
      try {
        match.assigned_to = new mongoose.Types.ObjectId(empParam);
      } catch {
        match.assigned_to = empParam;
      }
    }
  }

  // Courier status (comma separated)
  if (params.courierStatus) {
    const arr = String(params.courierStatus)
      .split(",")
      .map((s) => s.trim());
    match.courier_status = { $in: arr };
  }

  // Order amount filters
  if (params.orderAmountMin || params.orderAmountMax) {
    match.grand_total = {};
    if (params.orderAmountMin) {
      const minAmount = parseFloat(String(params.orderAmountMin));
      if (!isNaN(minAmount)) match.grand_total.$gte = minAmount;
    }
    if (params.orderAmountMax) {
      const maxAmount = parseFloat(String(params.orderAmountMax));
      if (!isNaN(maxAmount)) match.grand_total.$lte = maxAmount;
    }
  }

  // Progress status filter
  if (params.progressStatus && params.progressStatus !== "all") {
    const now = new Date();
    const currentTime = now.getTime();
    const tenHoursAgo = new Date(currentTime - 10 * 60 * 60 * 1000);

    if (params.progressStatus === "need-action") {
      match.$expr = {
        $eq: [
          {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$createdAt",
            },
          },
          {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$updatedAt",
            },
          },
        ],
      };
    } else if (params.progressStatus === "normal") {
      match.$expr = {
        $and: [
          {
            $ne: [
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$createdAt",
                },
              },
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$updatedAt",
                },
              },
            ],
          },
          { $gte: ["$updatedAt", tenHoursAgo] },
        ],
      };
    } else if (params.progressStatus === "poor") {
      match.$expr = {
        $and: [
          {
            $ne: [
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$createdAt",
                },
              },
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$updatedAt",
                },
              },
            ],
          },
          { $lt: ["$updatedAt", tenHoursAgo] },
        ],
      };
    }
  }

  // Print status filter
  if (params.printStatus) {
    if (params.printStatus === "printed") {
      match.is_printed = true;
    } else if (params.printStatus === "not_printed") {
      match.is_printed = { $ne: true };
    }
  }

  // Courier filter (orderCourier)
  if (
    params.orderCourier &&
    params.orderCourier !== "All Courier" &&
    params.orderCourier !== "all"
  ) {
    const arr = String(params.orderCourier)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (arr.length === 1) {
      const escapeRegExp = (s: string) =>
        s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
      match.courier = { $regex: new RegExp(`^${escapeRegExp(arr[0])}$`, "i") };
    } else if (arr.length > 1) {
      const escapeRegExp = (s: string) =>
        s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
      match.courier = {
        $in: arr.map((t) => new RegExp(`^${escapeRegExp(t)}$`, "i")),
      };
    }
  }

  // Payment status
  if (params.paymentStatus && params.paymentStatus !== "all") {
    match.payment_status = params.paymentStatus;
  }

  // Order tag - convert to ObjectId
  if (params.orderTag && params.orderTag !== "all") {
    const tags =
      typeof params.orderTag === "string"
        ? params.orderTag.split(",")
        : (params.orderTag as any[]);
    const cleaned = (tags || [])
      .map((t: any) => String(t).trim())
      .filter((t: string) => t.length > 0);
    if (cleaned.length > 0) {
      match.order_tag = {
        $in: cleaned.map((t: string) => {
          try {
            return new mongoose.Types.ObjectId(t);
          } catch {
            return t;
          }
        }),
      };
    }
  }

  // 'ref' param maps to order_status filter
  if (params.ref && params.ref !== "all") {
    const refs = String(params.ref)
      .split(",")
      .map((s) => s.trim());
    if (refs.length === 1) {
      match.order_status = refs[0];
    } else {
      match.order_status = { $in: refs };
    }
  }

  // Order source filter
  if (params.orderSource) {
    const src = String(params.orderSource);
    const srcArr = src
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const mapped = srcArr.map((id) => {
      try {
        return new mongoose.Types.ObjectId(id);
      } catch {
        return id;
      }
    });
    if (mapped.length === 1) {
      match.order_source = mapped[0];
    } else if (mapped.length > 1) {
      match.order_source = { $in: mapped };
    }
  }

  scoped.limitToVisibleStatuses(match);

  try {
    const districtOrderCounts = await OrderModel.aggregate([
      {
        $match: match,
      },
      {
        $group: {
          _id: "$district",
          orderCount: { $sum: 1 },
          totalRevenue: { $sum: "$grand_total" },
          averageOrderValue: { $avg: "$grand_total" },
        },
      },
      {
        $project: {
          _id: 0,
          district: "$_id",
          orderCount: 1,
          totalRevenue: 1,
          averageOrderValue: { $round: ["$averageOrderValue", 2] },
        },
      },
      {
        $sort: { orderCount: -1 }, // Sort by highest order count first
      },
    ]);

    return JSON.parse(JSON.stringify(districtOrderCounts));
  } catch (error) {
    console.error("Error fetching district order counts:", error);
    throw new Error("Failed to fetch district order counts");
  }
};

export const getOrderStatusCount = async (
  queryString?: string | Record<string, any>
): Promise<ICourierStatusCount[]> => {
  await connectToDatabase();

  // Normalize query params
  let params: Record<string, string | undefined> = {};
  if (typeof queryString === "string") {
    const sp = new URLSearchParams(queryString);
    sp.forEach((v, k) => (params[k] = v));
  } else if (queryString && typeof queryString === "object") {
    params = { ...(queryString as Record<string, any>) };
  }
  const scoped = await scopeParamsToCurrentUser(params);
  params = scoped.params;

  // Build match conditions from query params
  const match: Record<string, any> = {
    courier_status: { $exists: true, $ne: null },
  };

  // Date range
  if (params.from || params.to) {
    const from = params.from
      ? new Date(decodeURIComponent(params.from))
      : new Date(0);
    const to = params.to ? new Date(decodeURIComponent(params.to)) : new Date();
    match.createdAt = { $gte: from, $lte: to };
  }

  // Duplicate orders
  if (params.duplicateOrder === "true") {
    match.is_duplicate = true;
  }

  // Employee filter: support single id, comma-separated ids, or 'unassigned'
  if (params.employee) {
    const empParam = String(params.employee);
    if (empParam === "unassigned") {
      match.$or = match.$or || [];
      match.$or.push(
        { assigned_to: { $exists: false } },
        { assigned_to: null }
      );
    } else if (empParam.includes(",")) {
      const ids = empParam
        .split(",")
        .map((id) => id.trim())
        .map((id) => {
          try {
            return new mongoose.Types.ObjectId(id);
          } catch {
            return id;
          }
        });
      match.assigned_to = { $in: ids };
    } else {
      try {
        match.assigned_to = new mongoose.Types.ObjectId(empParam);
      } catch {
        match.assigned_to = empParam;
      }
    }
  }

  // District filter
  if (params.district && params.district !== "All District") {
    match.district = { $regex: params.district, $options: "i" };
  }

  // Thana filter
  if (params.thana) {
    match.thana = { $regex: params.thana, $options: "i" };
  }

  // Order status added at filter
  if (params.orderStatusAddedAtFrom || params.orderStatusAddedAtTo) {
    match.order_status_added_at = {};
    if (params.orderStatusAddedAtFrom) {
      match.order_status_added_at.$gte = new Date(
        decodeURIComponent(String(params.orderStatusAddedAtFrom))
      );
    }
    if (params.orderStatusAddedAtTo) {
      match.order_status_added_at.$lte = new Date(
        decodeURIComponent(String(params.orderStatusAddedAtTo))
      );
    }
  }

  // Courier status (comma separated) - when filtered, show only those
  if (params.courierStatus) {
    const arr = String(params.courierStatus)
      .split(",")
      .map((s) => s.trim());
    match.courier_status = { $in: arr };
  }

  // Order amount filters
  if (params.orderAmountMin || params.orderAmountMax) {
    match.grand_total = {};
    if (params.orderAmountMin) {
      const minAmount = parseFloat(String(params.orderAmountMin));
      if (!isNaN(minAmount)) match.grand_total.$gte = minAmount;
    }
    if (params.orderAmountMax) {
      const maxAmount = parseFloat(String(params.orderAmountMax));
      if (!isNaN(maxAmount)) match.grand_total.$lte = maxAmount;
    }
  }

  // Progress status filter
  if (params.progressStatus && params.progressStatus !== "all") {
    const now = new Date();
    const currentTime = now.getTime();
    const tenHoursAgo = new Date(currentTime - 10 * 60 * 60 * 1000);

    if (params.progressStatus === "need-action") {
      match.$expr = {
        $eq: [
          {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$createdAt",
            },
          },
          {
            $dateToString: {
              format: "%Y-%m-%d %H:%M:%S",
              date: "$updatedAt",
            },
          },
        ],
      };
    } else if (params.progressStatus === "normal") {
      match.$expr = {
        $and: [
          {
            $ne: [
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$createdAt",
                },
              },
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$updatedAt",
                },
              },
            ],
          },
          { $gte: ["$updatedAt", tenHoursAgo] },
        ],
      };
    } else if (params.progressStatus === "poor") {
      match.$expr = {
        $and: [
          {
            $ne: [
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$createdAt",
                },
              },
              {
                $dateToString: {
                  format: "%Y-%m-%d %H:%M:%S",
                  date: "$updatedAt",
                },
              },
            ],
          },
          { $lt: ["$updatedAt", tenHoursAgo] },
        ],
      };
    }
  }

  // Print status filter
  if (params.printStatus) {
    if (params.printStatus === "printed") {
      match.is_printed = true;
    } else if (params.printStatus === "not_printed") {
      match.is_printed = { $ne: true };
    }
  }

  // Courier filter (orderCourier)
  if (
    params.orderCourier &&
    params.orderCourier !== "All Courier" &&
    params.orderCourier !== "all"
  ) {
    const arr = String(params.orderCourier)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (arr.length === 1) {
      const escapeRegExp = (s: string) =>
        s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
      match.courier = { $regex: new RegExp(`^${escapeRegExp(arr[0])}$`, "i") };
    } else if (arr.length > 1) {
      const escapeRegExp = (s: string) =>
        s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
      match.courier = {
        $in: arr.map((t) => new RegExp(`^${escapeRegExp(t)}$`, "i")),
      };
    }
  }

  // Payment status
  if (params.paymentStatus && params.paymentStatus !== "all") {
    match.payment_status = params.paymentStatus;
  }

  // Order tag - convert to ObjectId
  if (params.orderTag && params.orderTag !== "all") {
    const tags =
      typeof params.orderTag === "string"
        ? params.orderTag.split(",")
        : (params.orderTag as any[]);
    const cleaned = (tags || [])
      .map((t: any) => String(t).trim())
      .filter((t: string) => t.length > 0);
    if (cleaned.length > 0) {
      match.order_tag = {
        $in: cleaned.map((t: string) => {
          try {
            return new mongoose.Types.ObjectId(t);
          } catch {
            return t;
          }
        }),
      };
    }
  }

  // 'ref' param maps to order_status filter
  if (params.ref && params.ref !== "all") {
    const refs = String(params.ref)
      .split(",")
      .map((s) => s.trim());
    if (refs.length === 1) {
      match.order_status = refs[0];
    } else {
      match.order_status = { $in: refs };
    }
  }

  // Order source filter
  if (params.orderSource) {
    const src = String(params.orderSource);
    const srcArr = src
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const mapped = srcArr.map((id) => {
      try {
        return new mongoose.Types.ObjectId(id);
      } catch {
        return id;
      }
    });
    if (mapped.length === 1) {
      match.order_source = mapped[0];
    } else if (mapped.length > 1) {
      match.order_source = { $in: mapped };
    }
  }

  scoped.limitToVisibleStatuses(match);

  try {
    const orderStatusCounts = await OrderModel.aggregate([
      {
        $match: match,
      },
      {
        $group: {
          _id: "$courier_status",
          orderCount: { $sum: 1 },
          totalValue: { $sum: "$grand_total" },
          averageOrderValue: { $avg: "$grand_total" },
        },
      },
      {
        $project: {
          _id: 0,
          status: "$_id",
          orderCount: 1,
          totalValue: { $round: ["$totalValue", 2] },
          averageOrderValue: { $round: ["$averageOrderValue", 2] },
        },
      },
      {
        $sort: { orderCount: -1 },
      },
    ]);

    // Map status codes to labels and include all courier statuses
    const statusMap = new Map(allCourierStatus.map((s) => [s.value, s.label]));
    const countsMap = new Map(
      orderStatusCounts.map((item) => [item.status, item])
    );

    const result: ICourierStatusCount[] = allCourierStatus.map((status) => {
      const data = countsMap.get(status.value);
      return {
        status: status.value,
        statusLabel: status.label,
        orderCount: data?.orderCount || 0,
        totalValue: data?.totalValue || 0,
        averageOrderValue: data?.averageOrderValue || 0,
      };
    });

    // Filter out statuses with 0 orders and sort by count
    return result
      .filter((item) => item.orderCount > 0)
      .sort((a, b) => b.orderCount - a.orderCount);
  } catch (error) {
    console.error("Error fetching order status counts:", error);
    throw new Error("Failed to fetch order status counts");
  }
};

export const getOrderPreviousStatusCount = async (
  targetStatus: string,
  queryString?: string | Record<string, any>
): Promise<ICourierStatusCount[]> => {
  await connectToDatabase();

  try {
    // Normalize query params
    let params: Record<string, string | undefined> = {};
    if (typeof queryString === "string") {
      const sp = new URLSearchParams(queryString);
      sp.forEach((v, k) => (params[k] = v));
    } else if (queryString && typeof queryString === "object") {
      params = { ...(queryString as Record<string, any>) };
    }
    const scoped = await scopeParamsToCurrentUser(params);
    params = scoped.params;

    // Define the order statuses in lifecycle order
    const statusOrder = [
      "pending",
      "processing",
      "confirmed",
      "in_courier",
      "delivered",
      "completed",
      "hold",
      "pending_return",
      "returned",
      "partially_returned",
      "cancelled",
      "damaged",
      "hand_delivery",
      "hand_delivery_completed",
      "in_complete",
      "other",
    ];

    // Get the index of the target status
    const targetIndex = statusOrder.indexOf(targetStatus);

    // If target status not found, return empty array
    if (targetIndex === -1) {
      return [];
    }

    // Get all statuses before the target status
    const previousStatuses = statusOrder.slice(0, targetIndex);

    // If no previous statuses, return empty array
    if (previousStatuses.length === 0) {
      return [];
    }

    // Build match conditions from query params
    const match: Record<string, any> = {
      order_status: { $in: previousStatuses },
    };

    // Date range
    if (params.from || params.to) {
      const from = params.from
        ? new Date(decodeURIComponent(params.from))
        : new Date(0);
      const to = params.to ? new Date(decodeURIComponent(params.to)) : new Date();
      match.createdAt = { $gte: from, $lte: to };
    }

    // Duplicate orders
    if (params.duplicateOrder === "true") {
      match.is_duplicate = true;
    }

    // Employee filter: support single id, comma-separated ids, or 'unassigned'
    if (params.employee) {
      const empParam = String(params.employee);
      if (empParam === "unassigned") {
        match.$or = match.$or || [];
        match.$or.push(
          { assigned_to: { $exists: false } },
          { assigned_to: null }
        );
      } else if (empParam.includes(",")) {
        const ids = empParam
          .split(",")
          .map((id) => id.trim())
          .map((id) => {
            try {
              return new mongoose.Types.ObjectId(id);
            } catch {
              return id;
            }
          });
        match.assigned_to = { $in: ids };
      } else {
        try {
          match.assigned_to = new mongoose.Types.ObjectId(empParam);
        } catch {
          match.assigned_to = empParam;
        }
      }
    }

    // District filter
    if (params.district && params.district !== "All District") {
      match.district = { $regex: params.district, $options: "i" };
    }

    // Thana filter
    if (params.thana) {
      match.thana = { $regex: params.thana, $options: "i" };
    }

    // Order status added at filter
    if (params.orderStatusAddedAtFrom || params.orderStatusAddedAtTo) {
      match.order_status_added_at = {};
      if (params.orderStatusAddedAtFrom) {
        match.order_status_added_at.$gte = new Date(
          decodeURIComponent(String(params.orderStatusAddedAtFrom))
        );
      }
      if (params.orderStatusAddedAtTo) {
        match.order_status_added_at.$lte = new Date(
          decodeURIComponent(String(params.orderStatusAddedAtTo))
        );
      }
    }

    // Courier status (comma separated)
    if (params.courierStatus) {
      const arr = String(params.courierStatus)
        .split(",")
        .map((s) => s.trim());
      match.courier_status = { $in: arr };
    }

    // Order amount filters
    if (params.orderAmountMin || params.orderAmountMax) {
      match.grand_total = {};
      if (params.orderAmountMin) {
        const minAmount = parseFloat(String(params.orderAmountMin));
        if (!isNaN(minAmount)) match.grand_total.$gte = minAmount;
      }
      if (params.orderAmountMax) {
        const maxAmount = parseFloat(String(params.orderAmountMax));
        if (!isNaN(maxAmount)) match.grand_total.$lte = maxAmount;
      }
    }

    // Progress status filter
    if (params.progressStatus && params.progressStatus !== "all") {
      const now = new Date();
      const currentTime = now.getTime();
      const tenHoursAgo = new Date(currentTime - 10 * 60 * 60 * 1000);

      if (params.progressStatus === "need-action") {
        match.$expr = {
          $eq: [
            {
              $dateToString: {
                format: "%Y-%m-%d %H:%M:%S",
                date: "$createdAt",
              },
            },
            {
              $dateToString: {
                format: "%Y-%m-%d %H:%M:%S",
                date: "$updatedAt",
              },
            },
          ],
        };
      } else if (params.progressStatus === "normal") {
        match.$expr = {
          $and: [
            {
              $ne: [
                {
                  $dateToString: {
                    format: "%Y-%m-%d %H:%M:%S",
                    date: "$createdAt",
                  },
                },
                {
                  $dateToString: {
                    format: "%Y-%m-%d %H:%M:%S",
                    date: "$updatedAt",
                  },
                },
              ],
            },
            { $gte: ["$updatedAt", tenHoursAgo] },
          ],
        };
      } else if (params.progressStatus === "poor") {
        match.$expr = {
          $and: [
            {
              $ne: [
                {
                  $dateToString: {
                    format: "%Y-%m-%d %H:%M:%S",
                    date: "$createdAt",
                  },
                },
                {
                  $dateToString: {
                    format: "%Y-%m-%d %H:%M:%S",
                    date: "$updatedAt",
                  },
                },
              ],
            },
            { $lt: ["$updatedAt", tenHoursAgo] },
          ],
        };
      }
    }

    // Print status filter
    if (params.printStatus) {
      if (params.printStatus === "printed") {
        match.is_printed = true;
      } else if (params.printStatus === "not_printed") {
        match.is_printed = { $ne: true };
      }
    }

    // Courier filter (orderCourier)
    if (
      params.orderCourier &&
      params.orderCourier !== "All Courier" &&
      params.orderCourier !== "all"
    ) {
      const arr = String(params.orderCourier)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (arr.length === 1) {
        const escapeRegExp = (s: string) =>
          s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
        match.courier = { $regex: new RegExp(`^${escapeRegExp(arr[0])}$`, "i") };
      } else if (arr.length > 1) {
        const escapeRegExp = (s: string) =>
          s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
        match.courier = {
          $in: arr.map((t) => new RegExp(`^${escapeRegExp(t)}$`, "i")),
        };
      }
    }

    // Payment status
    if (params.paymentStatus && params.paymentStatus !== "all") {
      match.payment_status = params.paymentStatus;
    }

    // Order tag - convert to ObjectId
    if (params.orderTag && params.orderTag !== "all") {
      const tags =
        typeof params.orderTag === "string"
          ? params.orderTag.split(",")
          : (params.orderTag as any[]);
      const cleaned = (tags || [])
        .map((t: any) => String(t).trim())
        .filter((t: string) => t.length > 0);
      if (cleaned.length > 0) {
        match.order_tag = {
          $in: cleaned.map((t: string) => {
            try {
              return new mongoose.Types.ObjectId(t);
            } catch {
              return t;
            }
          }),
        };
      }
    }

    // 'ref' param maps to order_status filter - but we already have order_status in match
    // The previousStatuses filter takes precedence over 'ref' param
    // Only apply ref filter if it's within the previousStatuses range
    if (params.ref && params.ref !== "all") {
      const refs = String(params.ref)
        .split(",")
        .map((s) => s.trim());
      // Filter refs to only include those in previousStatuses
      const validRefs = refs.filter((r) => previousStatuses.includes(r));
      if (validRefs.length > 0) {
        if (validRefs.length === 1) {
          match.order_status = validRefs[0];
        } else {
          match.order_status = { $in: validRefs };
        }
      }
    }

    // Order source filter
    if (params.orderSource) {
      const src = String(params.orderSource);
      const srcArr = src
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const mapped = srcArr.map((id) => {
        try {
          return new mongoose.Types.ObjectId(id);
        } catch {
          return id;
        }
      });
      if (mapped.length === 1) {
        match.order_source = mapped[0];
      } else if (mapped.length > 1) {
        match.order_source = { $in: mapped };
      }
    }

    scoped.limitToVisibleStatuses(match);

    const orderStatusCounts = await OrderModel.aggregate([
      {
        $match: match,
      },
      {
        $group: {
          _id: "$order_status",
          orderCount: { $sum: 1 },
          totalValue: { $sum: "$grand_total" },
          averageOrderValue: { $avg: "$grand_total" },
        },
      },
      {
        $project: {
          _id: 0,
          status: "$_id",
          orderCount: 1,
          totalValue: { $round: ["$totalValue", 2] },
          averageOrderValue: { $round: ["$averageOrderValue", 2] },
        },
      },
      {
        $sort: { orderCount: -1 },
      },
    ]);

    // Create status labels map
    const statusLabels = {
      pending: "Pending",
      processing: "Processing",
      delivered: "Delivered",
      completed: "Completed",
      in_courier: "In Courier",
      cancelled: "Cancelled",
      returned: "Returned",
      partially_returned: "Partially Returned",
      confirmed: "Confirmed",
      hold: "Hold",
      pending_return: "Pending Return",
      damaged: "Damaged",
      hand_delivery: "Hand Delivery",
      hand_delivery_completed: "Hand Delivery Completed",
      other: "Other",
      in_complete: "Incomplete",
    };

    // Map the results to include labels
    const countsMap = new Map(
      orderStatusCounts.map((item) => [item.status, item])
    );

    const result: ICourierStatusCount[] = previousStatuses.map((status) => {
      const data = countsMap.get(status);
      return {
        status: status,
        statusLabel:
          statusLabels[status as keyof typeof statusLabels] || status,
        orderCount: data?.orderCount || 0,
        totalValue: data?.totalValue || 0,
        averageOrderValue: data?.averageOrderValue || 0,
      };
    });

    // Filter out statuses with 0 orders and sort by status order (maintain lifecycle order)
    return result
      .filter((item) => item.orderCount > 0)
      .sort((a, b) => {
        const aIndex = statusOrder.indexOf(a.status);
        const bIndex = statusOrder.indexOf(b.status);
        return aIndex - bIndex; // Sort by lifecycle order, not count
      });
  } catch (error) {
    console.error("Error fetching previous status counts:", error);
    throw new Error("Failed to fetch previous status counts");
  }
};
