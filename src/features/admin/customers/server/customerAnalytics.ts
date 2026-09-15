import mongoose, { type PipelineStage } from "mongoose";
import { z } from "zod";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";

const optionalNumber = z.preprocess(
  (value) => (value === "" || value == null ? undefined : value),
  z.coerce.number().min(0).optional(),
);

export const customerAnalyticsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(100).optional(),
  customer_id: z.string().trim().optional(),
  email: z.string().trim().optional(),
  address: z.string().trim().optional(),
  district: z.string().trim().optional(),
  tag: z.string().trim().optional(),
  status: z.string().trim().optional(),
  created_start_date: z.coerce.date().optional(),
  created_end_date: z.coerce.date().optional(),
  first_order_start_date: z.coerce.date().optional(),
  first_order_end_date: z.coerce.date().optional(),
  last_order_start_date: z.coerce.date().optional(),
  last_order_end_date: z.coerce.date().optional(),
  order_start_date: z.coerce.date().optional(),
  order_end_date: z.coerce.date().optional(),
  min_orders: optionalNumber,
  max_orders: optionalNumber,
  min_delivered_orders: optionalNumber,
  max_delivered_orders: optionalNumber,
  min_order_quantity: optionalNumber,
  max_order_quantity: optionalNumber,
  min_delivered_quantity: optionalNumber,
  max_delivered_quantity: optionalNumber,
  min_notes: optionalNumber,
  max_notes: optionalNumber,
  min_item_amount: optionalNumber,
  max_item_amount: optionalNumber,
  order_status_filter: z.string().trim().max(50).optional(),
  order_status_exclude: z
    .union([
      z.boolean(),
      z.enum(["true", "false"]).transform((v) => v === "true"),
    ])
    .optional(),
  order_source_filter: z.string().trim().max(50).optional(),
  order_source_exclude: z
    .union([
      z.boolean(),
      z.enum(["true", "false"]).transform((v) => v === "true"),
    ])
    .optional(),
  previous_order_status: z.string().trim().max(50).optional(),
  employee_id: z.string().trim().optional(),
  order_district: z.string().trim().max(100).optional(),
  area: z.string().trim().max(100).optional(),
  product_category_id: z.string().trim().optional(),
  min_order_amount: optionalNumber,
  max_order_amount: optionalNumber,
  min_average_order_value: optionalNumber,
  max_average_order_value: optionalNumber,
  min_courier_orders: optionalNumber,
  max_courier_orders: optionalNumber,
  min_success_rate: optionalNumber,
  max_success_rate: optionalNumber,
  courier_success_rate: z.string().optional(),
  customer_type: z.string().optional(),
  level: z.string().optional(),
  status_counts: z.string().optional(),
  product_ids: z.string().optional(),
  product_match: z.enum(["any", "all", "none"]).default("any"),
  min_product_quantity: optionalNumber,
  segment: z.enum(["new", "repeat", "one_time", "inactive", "vip"]).optional(),
  sort: z
    .enum([
      "createdAt",
      "name",
      "total_orders",
      "total_order_amount",
      "average_order_value",
      "last_order_date",
      "first_order_date",
      "courier_success_rate",
      "delivered_orders",
    ])
    .default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type CustomerAnalyticsQuery = z.infer<
  typeof customerAnalyticsQuerySchema
>;

type CountRule = { status: string; min?: number; max?: number };

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const endOfDay = (value: Date) =>
  new Date(new Date(value).setHours(23, 59, 59, 999));

function parseStatusCounts(value?: string): CountRule[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return z
      .array(
        z.object({
          status: z
            .string()
            .regex(/^[a-z0-9_-]+$/)
            .max(50),
          min: optionalNumber,
          max: optionalNumber,
        }),
      )
      .max(20)
      .parse(parsed);
  } catch {
    return [];
  }
}

function objectIds(value?: string): mongoose.Types.ObjectId[] {
  return (value || "")
    .split(",")
    .filter(mongoose.isValidObjectId)
    .slice(0, 20)
    .map((id) => new mongoose.Types.ObjectId(id));
}

export function buildCustomerAnalyticsPipeline(
  query: CustomerAnalyticsQuery,
  paginated = true,
): PipelineStage[] {
  const early: Record<string, unknown> = {};
  const and: Record<string, unknown>[] = [];
  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search), "i");
    and.push({
      $or: [
        { name: regex },
        { phone: regex },
        { alternative_phone: regex },
        { email: regex },
        { address: regex },
        { district: regex },
      ],
    });
  }
  if (query.customer_id && mongoose.isValidObjectId(query.customer_id))
    early._id = new mongoose.Types.ObjectId(query.customer_id);
  if (query.email) early.email = new RegExp(escapeRegex(query.email), "i");
  if (query.address)
    early.address = new RegExp(escapeRegex(query.address), "i");
  if (query.district && query.district !== "all")
    early.district = query.district;
  if (query.status && query.status !== "all") early.status = query.status;
  if (query.tag && query.tag !== "all")
    early.customer_tag =
      query.tag === "no_tag" ? null : new mongoose.Types.ObjectId(query.tag);
  if (query.created_start_date || query.created_end_date)
    early.createdAt = {
      ...(query.created_start_date ? { $gte: query.created_start_date } : {}),
      ...(query.created_end_date
        ? { $lte: endOfDay(query.created_end_date) }
        : {}),
    };
  if (query.segment === "vip") early.vip_customer = true;
  if (and.length) early.$and = and;

  const orderDateMatch =
    query.order_start_date || query.order_end_date
      ? {
          createdAt: {
            ...(query.order_start_date ? { $gte: query.order_start_date } : {}),
            ...(query.order_end_date
              ? { $lte: endOfDay(query.order_end_date) }
              : {}),
          },
        }
      : {};
  const products = objectIds(query.product_ids);
  const categoryId =
    query.product_category_id &&
    mongoose.isValidObjectId(query.product_category_id)
      ? new mongoose.Types.ObjectId(query.product_category_id)
      : null;
  const statusRules = parseStatusCounts(query.status_counts);

  const earlyPipeline: PipelineStage[] = Object.keys(early).length
    ? [{ $match: early }]
    : [];
  const pipeline: PipelineStage[] = [];
  pipeline.push({
    $lookup: {
      from: "orders",
      let: { customerId: "$_id" },
      as: "orders",
      pipeline: [
        {
          $match: {
            $expr: { $eq: ["$customer", "$$customerId"] },
            ...orderDateMatch,
          },
        },
        { $sort: { createdAt: -1 } },
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "order_id",
            as: "items",
          },
        },
        {
          $lookup: {
            from: "productvariants",
            localField: "items.product_variant_id",
            foreignField: "_id",
            as: "variants",
          },
        },
        {
          $lookup: {
            from: "products",
            localField: "variants.product_id",
            foreignField: "_id",
            as: "products",
          },
        },
        {
          $project: {
            invoice_id: 1,
            shipping_address: 1,
            district: 1,
            thana: 1,
            assigned_to: 1,
            order_source: 1,
            source_channel: 1,
            variants: 1,
            createdAt: 1,
            order_status: 1,
            payment_status: 1,
            grand_total: 1,
            courier: 1,
            courier_status: 1,
            steadfast_status: 1,
            courier_inv_id: 1,
            steadfast_consignment_id: 1,
            items: 1,
            products: 1,
            product_ids: "$variants.product_id",
          },
        },
      ],
    },
  });
  pipeline.push({
    $addFields: {
      total_orders: { $size: "$orders" },
      all_items: {
        $reduce: {
          input: "$orders.items",
          initialValue: [],
          in: { $concatArrays: ["$$value", "$$this"] },
        },
      },
      matching_product_variant_ids: {
        $reduce: {
          input: "$orders.variants",
          initialValue: [],
          in: { $concatArrays: ["$$value", "$$this"] },
        },
      },
      previous_order_status: {
        $arrayElemAt: ["$orders.order_status", 1],
      },
      first_order_date: { $min: "$orders.createdAt" },
      last_order_date: { $max: "$orders.createdAt" },
      total_order_amount: { $sum: "$orders.grand_total" },
      delivered_orders: {
        $size: {
          $filter: {
            input: "$orders",
            as: "o",
            cond: {
              $in: [
                "$$o.order_status",
                ["delivered", "completed", "hand_delivery_completed"],
              ],
            },
          },
        },
      },
      cancelled_orders: {
        $size: {
          $filter: {
            input: "$orders",
            as: "o",
            cond: { $eq: ["$$o.order_status", "cancelled"] },
          },
        },
      },
      returned_orders: {
        $size: {
          $filter: {
            input: "$orders",
            as: "o",
            cond: {
              $in: [
                "$$o.order_status",
                ["returned", "partially_returned", "pending_return"],
              ],
            },
          },
        },
      },
      courier_orders: {
        $filter: {
          input: "$orders",
          as: "o",
          cond: {
            $or: [
              {
                $and: [
                  { $ne: ["$$o.courier", null] },
                  { $ne: ["$$o.courier", "others"] },
                ],
              },
              { $ne: ["$$o.courier_inv_id", null] },
              { $ne: ["$$o.steadfast_consignment_id", null] },
            ],
          },
        },
      },
      status_counts_array: {
        $map: {
          input: { $setUnion: ["$orders.order_status", []] },
          as: "s",
          in: {
            k: "$$s",
            v: {
              $size: {
                $filter: {
                  input: "$orders",
                  as: "o",
                  cond: { $eq: ["$$o.order_status", "$$s"] },
                },
              },
            },
          },
        },
      },
      purchased_product_ids: {
        $reduce: {
          input: "$orders.product_ids",
          initialValue: [],
          in: { $setUnion: ["$$value", "$$this"] },
        },
      },
    },
  });
  pipeline.push({
    $addFields: {
      order_quantity: { $sum: "$all_items.quantity" },
      delivered_quantity: {
        $reduce: {
          input: "$orders",
          initialValue: 0,
          in: {
            $add: [
              "$$value",
              {
                $cond: [
                  {
                    $in: [
                      "$$this.order_status",
                      ["delivered", "completed", "hand_delivery_completed"],
                    ],
                  },
                  { $sum: "$$this.items.quantity" },
                  0,
                ],
              },
            ],
          },
        },
      },
      average_order_value: {
        $cond: [
          { $gt: ["$total_orders", 0] },
          { $divide: ["$total_order_amount", "$total_orders"] },
          0,
        ],
      },
      total_courier_orders: { $size: "$courier_orders" },
      status_counts: { $arrayToObject: "$status_counts_array" },
      successful_deliveries: {
        $size: {
          $filter: {
            input: "$courier_orders",
            as: "o",
            cond: {
              $or: [
                {
                  $in: [
                    "$$o.order_status",
                    ["delivered", "completed", "hand_delivery_completed"],
                  ],
                },
                {
                  $in: [
                    { $toLower: { $ifNull: ["$$o.courier_status", ""] } },
                    ["delivered", "delivery_completed"],
                  ],
                },
                {
                  $in: [
                    { $toLower: { $ifNull: ["$$o.steadfast_status", ""] } },
                    ["delivered", "delivery_completed"],
                  ],
                },
              ],
            },
          },
        },
      },
      failed_deliveries: {
        $size: {
          $filter: {
            input: "$courier_orders",
            as: "o",
            cond: {
              $or: [
                {
                  $in: ["$$o.order_status", ["returned", "partially_returned"]],
                },
                {
                  $regexMatch: {
                    input: {
                      $toLower: { $ifNull: ["$$o.courier_status", ""] },
                    },
                    regex: "return|cancel|fail",
                  },
                },
                {
                  $regexMatch: {
                    input: {
                      $toLower: { $ifNull: ["$$o.steadfast_status", ""] },
                    },
                    regex: "return|cancel|fail",
                  },
                },
              ],
            },
          },
        },
      },
    },
  });
  pipeline.push({
    $addFields: {
      courier_success_rate: {
        $cond: [
          { $gt: ["$total_courier_orders", 0] },
          {
            $multiply: [
              { $divide: ["$successful_deliveries", "$total_courier_orders"] },
              100,
            ],
          },
          null,
        ],
      },
    },
  });

  if (query.min_notes !== undefined || query.max_notes !== undefined) {
    pipeline.push({
      $lookup: {
        from: "ordernotes",
        localField: "orders._id",
        foreignField: "order_id",
        pipeline: [{ $match: { status: "active" } }, { $project: { _id: 1 } }],
        as: "customer_order_notes",
      },
    });
    pipeline.push({
      $addFields: {
        note_count: {
          $add: [
            { $size: "$customer_order_notes" },
            {
              $cond: [
                { $gt: [{ $strLenCP: { $ifNull: ["$notes", ""] } }, 0] },
                1,
                0,
              ],
            },
          ],
        },
      },
    });
  }

  const calculated: Record<string, unknown> = {};
  const range = (field: string, min?: number, max?: number) => {
    if (min !== undefined || max !== undefined)
      calculated[field] = {
        ...(min !== undefined ? { $gte: min } : {}),
        ...(max !== undefined ? { $lte: max } : {}),
      };
  };
  range("total_orders", query.min_orders, query.max_orders);
  range(
    "delivered_orders",
    query.min_delivered_orders,
    query.max_delivered_orders,
  );
  range("order_quantity", query.min_order_quantity, query.max_order_quantity);
  range(
    "delivered_quantity",
    query.min_delivered_quantity,
    query.max_delivered_quantity,
  );
  range("note_count", query.min_notes, query.max_notes);
  range("total_order_amount", query.min_order_amount, query.max_order_amount);
  range(
    "average_order_value",
    query.min_average_order_value,
    query.max_average_order_value,
  );
  range(
    "total_courier_orders",
    query.min_courier_orders,
    query.max_courier_orders,
  );
  range("courier_success_rate", query.min_success_rate, query.max_success_rate);
  if (query.courier_success_rate && query.courier_success_rate !== "all") {
    const legacyRate = Number(query.courier_success_rate.replace("gt_", ""));
    if (Number.isFinite(legacyRate))
      calculated.courier_success_rate =
        query.courier_success_rate === "100" ? 100 : { $gt: legacyRate };
  }
  if (query.first_order_start_date || query.first_order_end_date)
    calculated.first_order_date = {
      ...(query.first_order_start_date
        ? { $gte: query.first_order_start_date }
        : {}),
      ...(query.first_order_end_date
        ? { $lte: endOfDay(query.first_order_end_date) }
        : {}),
    };
  if (query.last_order_start_date || query.last_order_end_date)
    calculated.last_order_date = {
      ...(query.last_order_start_date
        ? { $gte: query.last_order_start_date }
        : {}),
      ...(query.last_order_end_date
        ? { $lte: endOfDay(query.last_order_end_date) }
        : {}),
    };
  if (query.segment === "new") calculated.total_orders = 0;
  if (query.segment === "repeat") calculated.total_orders = { $gte: 2 };
  if (query.customer_type === "repeat") calculated.total_orders = { $gte: 2 };
  if (query.customer_type === "new") calculated.total_orders = 0;
  if (query.customer_type === "one_time") calculated.total_orders = 1;
  if (query.segment === "one_time") calculated.total_orders = 1;
  const levelConditions: Record<string, unknown>[] = [];
  if (query.level === "0")
    levelConditions.push({ delivered_orders: 0, cancelled_orders: { $lt: 3 } });
  if (query.level === "1") levelConditions.push({ delivered_orders: 1 });
  if (query.level === "2")
    levelConditions.push({ delivered_orders: { $gte: 2, $lte: 5 } });
  if (query.level === "3")
    levelConditions.push({ delivered_orders: { $gte: 6, $lte: 10 } });
  if (query.level === "4")
    levelConditions.push({ delivered_orders: { $gte: 11 } });
  if (query.level === "-1")
    levelConditions.push({ delivered_orders: 0, cancelled_orders: { $gte: 3 } });
  if (levelConditions.length) {
    const conditions =
      (calculated.$and as Record<string, unknown>[] | undefined) || [];
    conditions.push(...levelConditions);
    calculated.$and = conditions;
  }
  if (query.segment === "inactive")
    calculated.last_order_date = { $lt: new Date(Date.now() - 90 * 86400000) };
  if (query.order_status_filter)
    calculated["orders.order_status"] = query.order_status_exclude
      ? { $ne: query.order_status_filter }
      : query.order_status_filter;
  if (
    query.order_source_filter &&
    mongoose.isValidObjectId(query.order_source_filter)
  )
    calculated["orders.order_source"] = query.order_source_exclude
      ? { $ne: new mongoose.Types.ObjectId(query.order_source_filter) }
      : new mongoose.Types.ObjectId(query.order_source_filter);
  if (query.previous_order_status)
    calculated.previous_order_status = query.previous_order_status;
  if (query.employee_id && mongoose.isValidObjectId(query.employee_id))
    calculated["orders.assigned_to"] = new mongoose.Types.ObjectId(
      query.employee_id,
    );
  if (query.order_district)
    calculated["orders.district"] = new RegExp(
      escapeRegex(query.order_district),
      "i",
    );
  if (query.area)
    calculated["orders.thana"] = new RegExp(escapeRegex(query.area), "i");
  if (categoryId) calculated["orders.products.category_id"] = categoryId;
  if (
    query.min_item_amount !== undefined ||
    query.max_item_amount !== undefined
  )
    calculated.all_items = {
      $elemMatch: {
        unit_price: {
          ...(query.min_item_amount !== undefined
            ? { $gte: query.min_item_amount }
            : {}),
          ...(query.max_item_amount !== undefined
            ? { $lte: query.max_item_amount }
            : {}),
        },
      },
    };
  for (const rule of statusRules) {
    const comparisons: Record<string, unknown>[] = [];
    if (rule.min !== undefined)
      comparisons.push({
        $gte: [{ $ifNull: [`$status_counts.${rule.status}`, 0] }, rule.min],
      });
    if (rule.max !== undefined)
      comparisons.push({
        $lte: [{ $ifNull: [`$status_counts.${rule.status}`, 0] }, rule.max],
      });
    if (comparisons.length) {
      const conditions =
        (calculated.$and as Record<string, unknown>[] | undefined) || [];
      conditions.push(
        ...comparisons.map((expression) => ({ $expr: expression })),
      );
      calculated.$and = conditions;
    }
  }
  if (products.length)
    calculated.purchased_product_ids =
      query.product_match === "all"
        ? { $all: products }
        : query.product_match === "none"
          ? { $nin: products }
          : { $in: products };
  if (products.length && query.min_product_quantity !== undefined) {
    const conditions =
      (calculated.$and as Record<string, unknown>[] | undefined) || [];
    conditions.push({
      $expr: {
        $gt: [
          {
            $size: {
              $filter: {
                input: "$all_items",
                as: "item",
                cond: {
                  $and: [
                    { $gte: ["$$item.quantity", query.min_product_quantity] },
                    {
                      $in: [
                        "$$item.product_variant_id",
                        {
                          $map: {
                            input: {
                              $filter: {
                                input: "$matching_product_variant_ids",
                                as: "variant",
                                cond: {
                                  $in: ["$$variant.product_id", products],
                                },
                              },
                            },
                            as: "variant",
                            in: "$$variant._id",
                          },
                        },
                      ],
                    },
                  ],
                },
              },
            },
          },
          0,
        ],
      },
    });
    calculated.$and = conditions;
  }
  const calculatedPipeline: PipelineStage[] = Object.keys(calculated).length
    ? [{ $match: calculated }]
    : [];
  const analyticsPipeline = [...pipeline];
  const detailPipeline: PipelineStage[] = [];

  detailPipeline.push({
    $lookup: {
      from: "customertags",
      localField: "customer_tag",
      foreignField: "_id",
      as: "customer_tags",
    },
  });
  detailPipeline.push({
    $project: {
      courier_orders: 0,
      status_counts_array: 0,
      all_items: 0,
      matching_product_variant_ids: 0,
      customer_order_notes: 0,
      ...(paginated ? {} : { orders: 0 }),
    },
  });

  const sort: Record<string, 1 | -1> = {
    [query.sort]: query.order === "asc" ? 1 : -1,
    _id: 1,
  };
  // Exports retain their existing complete analytics and ordering.
  if (!paginated)
    return [
      ...earlyPipeline,
      ...analyticsPipeline,
      ...calculatedPipeline,
      ...detailPipeline,
      { $sort: sort },
    ];

  const pagePipeline: PipelineStage.FacetPipelineStage[] = [
    { $skip: (query.page - 1) * query.limit },
    { $limit: query.limit },
  ];
  if (
    !calculatedPipeline.length &&
    ["createdAt", "name"].includes(query.sort)
  ) {
    // Customer-only filters and sorting need no order reads to count or page.
    // Keep sorting before the facet so MongoDB can use a customer index.
    return [
      ...earlyPipeline,
      { $sort: sort },
      {
        $facet: {
          metadata: [{ $count: "total" }],
          data: [
            ...pagePipeline,
            ...analyticsPipeline,
            ...detailPipeline,
          ] as PipelineStage.FacetPipelineStage[],
        },
      },
    ];
  }

  // Analytics filters/sorts still evaluate every candidate, but full product
  // documents are only needed for the returned page. Product membership needs
  // items and variants only when a valid product filter is present.
  const fullLookup = (analyticsPipeline[0] as PipelineStage.Lookup).$lookup;
  const summaryLookup: PipelineStage.Lookup = {
    $lookup: {
      ...fullLookup,
      pipeline: fullLookup.pipeline!.filter((stage) => {
        if (!("$lookup" in stage)) return true;
        if (categoryId) return true;
        if (stage.$lookup.from === "orderitems")
          return (
            products.length > 0 ||
            query.min_order_quantity !== undefined ||
            query.max_order_quantity !== undefined ||
            query.min_delivered_quantity !== undefined ||
            query.max_delivered_quantity !== undefined ||
            query.min_item_amount !== undefined ||
            query.max_item_amount !== undefined
          );
        if (stage.$lookup.from === "productvariants")
          return products.length > 0;
        return false;
      }),
    },
  };
  return [
    ...earlyPipeline,
    summaryLookup,
    ...analyticsPipeline.slice(1),
    ...calculatedPipeline,
    // Do not carry order arrays through the sort or count facet.
    {
      $project: {
        orders: 0,
        courier_orders: 0,
        status_counts_array: 0,
        all_items: 0,
        matching_product_variant_ids: 0,
        customer_order_notes: 0,
      },
    },
    {
      $facet: {
        metadata: [{ $count: "total" }],
        data: [
          { $sort: sort },
          ...pagePipeline,
          ...analyticsPipeline,
          ...detailPipeline,
        ] as PipelineStage.FacetPipelineStage[],
      },
    },
  ];
}

export async function queryCustomerAnalytics(
  query: CustomerAnalyticsQuery,
  paginated = true,
  maximumRows?: number,
) {
  const pipeline = buildCustomerAnalyticsPipeline(query, paginated);
  if (!paginated && maximumRows) pipeline.push({ $limit: maximumRows });
  return CustomerModel.aggregate(pipeline).allowDiskUse(true);
}
