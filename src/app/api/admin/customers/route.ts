import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateSearchParams } from "@/utils/validation";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import { z } from "zod";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";

// Validation schema for query parameters
const customerQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),

  // Search parameters
  search: z.string().optional(), // Search by name or phone
  phone: z.string().optional(), // Phone search (exact match prioritized)

  // Date filters
  created_start_date: z.string().optional(),
  created_end_date: z.string().optional(),
  last_order_start_date: z.string().optional(),
  last_order_end_date: z.string().optional(),

  // Order count filters
  min_orders: z.coerce.number().min(0).optional(),
  max_orders: z.coerce.number().min(0).optional(),

  // Order status filters
  order_statuses: z.string().optional(), // comma-separated

  // Product filter
  product: z.string().optional(), // Product ID

  // Success rate filter
  courier_success_rate: z
    .enum([
      "all",
      "gt_10",
      "gt_20",
      "gt_30",
      "gt_40",
      "gt_50",
      "gt_60",
      "gt_70",
      "gt_80",
      "gt_90",
      "100",
    ])
    .default("all"),

  // Customer type filter
  customer_type: z.enum(["all", "repeat"]).default("all"),

  // Tag filter
  tag: z.string().optional(), // "all", "no_tag", or tag ID

  // Level filter
  level: z.enum(["all", "-1", "0", "1", "2", "3", "4"]).default("all"),

  // District filter
  district: z.string().optional(),

  // Order amount filters
  min_order_amount: z.coerce.number().min(0).optional(),
  max_order_amount: z.coerce.number().min(0).optional(),

  // Summary flag
  summary: z.enum(["true", "false"]).default("false"),
});

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    const searchParams = new URL(request.url).searchParams;
    const queryParams = validateSearchParams(searchParams, customerQuerySchema);

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      // Handle summary request with empty data
      if (queryParams.summary === "true") {
        const emptySummaryData = {
          total_customers: 0,
          active_customers: 0,
          repeat_customers: 0,
          current_month_customers: 0,
          recent_customers: 0,
          top_districts: [],
          customers_by_status: [],
        };
        return createSuccessResponse(emptySummaryData);
      }

      // Handle paginated request with empty data
      const emptyResponse = {
        customers: [],
        pagination: {
          page: queryParams.page,
          limit: queryParams.limit,
          total: 0,
          totalPages: 0,
          hasNext: false,
          hasPrev: false,
        },
        filters: {
          search: queryParams.search || null,
          phone: queryParams.phone || null,
          created_date_range: {
            start: queryParams.created_start_date || null,
            end: queryParams.created_end_date || null,
          },
          last_order_date_range: {
            start: queryParams.last_order_start_date || null,
            end: queryParams.last_order_end_date || null,
          },
          order_count_range: {
            min: queryParams.min_orders || null,
            max: queryParams.max_orders || null,
          },
          order_statuses: queryParams.order_statuses?.split(",") || null,
          product: queryParams.product || null,
          courier_success_rate: queryParams.courier_success_rate,
          customer_type: queryParams.customer_type,
          tag: queryParams.tag || null,
          district: queryParams.district || null,
          order_amount_range: {
            min: queryParams.min_order_amount || null,
            max: queryParams.max_order_amount || null,
          },
        },
      };
      return createSuccessResponse(emptyResponse);
    }

    // Handle summary request (normal flow when safe mode is off)
    if (queryParams.summary === "true") {
      return await handleSummaryRequest();
    }

    console.log('[Customers API] Starting OPTIMIZED aggregation with params:', {
      page: queryParams.page,
      limit: queryParams.limit,
      search: queryParams.search,
      hasFilters: Object.keys(queryParams).length > 4
    });

    const page = queryParams.page;
    const limit = queryParams.limit;
    const skip = (page - 1) * limit;

    // Build OPTIMIZED pipeline following order-management pattern
    const pipeline: any[] = [];

    // ============================================================
    // STEP 1: EARLY FILTERS (No lookups required)
    // ============================================================
    const earlyMatch: any = {};

    // Search by name or phone (no lookup needed)
    if (queryParams.search) {
      try {
        const cleanSearch = queryParams.search.replace(/\D/g, "");
        const escapeRegex = (str: string) =>
          str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const escapedSearch = escapeRegex(queryParams.search);

        const searchConditions: any[] = [
          { name: { $regex: escapedSearch, $options: "i" } },
        ];

        if (cleanSearch.length > 0) {
          searchConditions.push(
            { phone: { $regex: cleanSearch, $options: "i" } },
            { alternative_phone: { $regex: cleanSearch, $options: "i" } },
            { phone: queryParams.search },
            { alternative_phone: queryParams.search }
          );
        } else {
          searchConditions.push(
            { phone: { $regex: escapedSearch, $options: "i" } },
            { alternative_phone: { $regex: escapedSearch, $options: "i" } }
          );
        }
        earlyMatch.$or = searchConditions;
      } catch (error) {
        console.error("Error building search query:", error);
        earlyMatch.name = { $regex: queryParams.search, $options: "i" };
      }
    }

    // Phone search (no lookup needed)
    if (queryParams.phone) {
      const cleanPhone = queryParams.phone.replace(/\D/g, "");
      const phoneForRegex = queryParams.phone.replace(/\+/g, "");
      const escapedPhone = phoneForRegex.replace(/[.*?^${}()|[\]\\]/g, "\\$&");

      if (earlyMatch.$or) {
        earlyMatch.$and = [
          { $or: earlyMatch.$or },
          {
            $or: [
              { phone: queryParams.phone },
              { alternative_phone: queryParams.phone },
              { phone: cleanPhone },
              { alternative_phone: cleanPhone },
              { phone: { $regex: escapedPhone, $options: "i" } },
              { alternative_phone: { $regex: escapedPhone, $options: "i" } },
              { phone: { $regex: cleanPhone, $options: "i" } },
              { alternative_phone: { $regex: cleanPhone, $options: "i" } },
            ],
          },
        ];
        delete earlyMatch.$or;
      } else {
        earlyMatch.$or = [
          { phone: queryParams.phone },
          { alternative_phone: queryParams.phone },
          { phone: cleanPhone },
          { alternative_phone: cleanPhone },
          { phone: { $regex: escapedPhone, $options: "i" } },
          { alternative_phone: { $regex: escapedPhone, $options: "i" } },
          { phone: { $regex: cleanPhone, $options: "i" } },
          { alternative_phone: { $regex: cleanPhone, $options: "i" } },
        ];
      }
    }

    // Created date filter (no lookup needed)
    if (queryParams.created_start_date || queryParams.created_end_date) {
      earlyMatch.createdAt = {};
      if (queryParams.created_start_date) {
        const startDate = new Date(queryParams.created_start_date);
        startDate.setHours(0, 0, 0, 0);
        earlyMatch.createdAt.$gte = startDate;
      }
      if (queryParams.created_end_date) {
        const endDate = new Date(queryParams.created_end_date);
        endDate.setHours(23, 59, 59, 999);
        earlyMatch.createdAt.$lte = endDate;
      }
    }

    // District filter (no lookup needed)
    if (queryParams.district) {
      earlyMatch.district = queryParams.district;
    }

    // Tag filter (no lookup needed)
    if (queryParams.tag && queryParams.tag !== "all") {
      if (queryParams.tag === "no_tag") {
        earlyMatch.$or = earlyMatch.$or || [];
        earlyMatch.$or.push(
          { customer_tag: { $exists: false } },
          { customer_tag: null }
        );
      } else {
        earlyMatch.customer_tag = new mongoose.Types.ObjectId(queryParams.tag);
      }
    }

    // Repeat customer filter (uses total_order field in customer doc)
    if (queryParams.customer_type === "repeat") {
      earlyMatch.total_order = { $gt: 1 };
    }

    // Apply early filters
    if (Object.keys(earlyMatch).length > 0) {
      pipeline.push({ $match: earlyMatch });
    }

    // ============================================================
    // STEP 2: LIGHTWEIGHT ORDERS LOOKUP (for calculated filters only)
    // Only do this if we have filters that require order data
    // ============================================================
    const needsOrdersData = !!(
      queryParams.min_orders !== undefined ||
      queryParams.max_orders !== undefined ||
      queryParams.last_order_start_date ||
      queryParams.last_order_end_date ||
      queryParams.order_statuses ||
      queryParams.product ||
      queryParams.courier_success_rate !== "all" ||
      queryParams.min_order_amount !== undefined ||
      queryParams.max_order_amount !== undefined ||
      queryParams.level !== "all"
    );

    if (needsOrdersData) {
      pipeline.push({
        $lookup: {
          from: "orders",
          localField: "_id",
          foreignField: "customer",
          as: "orders",
          pipeline: [
            {
              $project: {
                order_status: 1,
                createdAt: 1,
                grand_total: 1,
                // Only include items if needed for product filter
                ...(queryParams.product && {
                  items: {
                    $map: {
                      input: "$items",
                      as: "item",
                      in: {
                        product_variant_id: "$$item.product_variant_id",
                        quantity: "$$item.quantity",
                        unit_price: "$$item.unit_price",
                      },
                    },
                  },
                }),
              },
            },
          ],
        },
      });

      // Calculate order metrics for filtering
      pipeline.push({
        $addFields: {
          total_orders: { $size: "$orders" },
          completed_orders: {
            $size: {
              $filter: {
                input: "$orders",
                cond: {
                  $in: [
                    "$$this.order_status",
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
                cond: { $eq: ["$$this.order_status", "cancelled"] },
              },
            },
          },
          last_order_date: { $max: "$orders.createdAt" },
          total_order_amount: { $sum: "$orders.grand_total" },
        },
      });

      // Apply calculated field filters
      const calculatedMatch: any = {};

      if (queryParams.min_orders !== undefined) {
        calculatedMatch.total_orders = { $gte: queryParams.min_orders };
      }
      if (queryParams.max_orders !== undefined) {
        calculatedMatch.total_orders = {
          ...calculatedMatch.total_orders,
          $lte: queryParams.max_orders,
        };
      }

      if (queryParams.last_order_start_date || queryParams.last_order_end_date) {
        calculatedMatch.last_order_date = {};
        if (queryParams.last_order_start_date) {
          const startDate = new Date(queryParams.last_order_start_date);
          startDate.setHours(0, 0, 0, 0);
          calculatedMatch.last_order_date.$gte = startDate;
        }
        if (queryParams.last_order_end_date) {
          const endDate = new Date(queryParams.last_order_end_date);
          endDate.setHours(23, 59, 59, 999);
          calculatedMatch.last_order_date.$lte = endDate;
        }
      }

      if (queryParams.courier_success_rate !== "all") {
        const rate = parseInt(queryParams.courier_success_rate.replace("gt_", ""));
        pipeline.push({
          $addFields: {
            success_rate: {
              $cond: [
                { $gt: ["$total_orders", 0] },
                {
                  $multiply: [
                    { $divide: ["$completed_orders", "$total_orders"] },
                    100,
                  ],
                },
                0,
              ],
            },
          },
        });

        if (queryParams.courier_success_rate === "100") {
          calculatedMatch.success_rate = 100;
        } else {
          calculatedMatch.success_rate = { $gt: rate };
        }
      }

      if (queryParams.min_order_amount !== undefined) {
        calculatedMatch.total_order_amount = { $gte: queryParams.min_order_amount };
      }
      if (queryParams.max_order_amount !== undefined) {
        calculatedMatch.total_order_amount = {
          ...calculatedMatch.total_order_amount,
          $lte: queryParams.max_order_amount,
        };
      }

      if (queryParams.level && queryParams.level !== "all") {
        const level = parseInt(queryParams.level);
        switch (level) {
          case -1:
            calculatedMatch.completed_orders = { $eq: 0 };
            calculatedMatch.cancelled_orders = { $gte: 3 };
            break;
          case 0:
            calculatedMatch.completed_orders = { $eq: 0 };
            calculatedMatch.$or = [
              { cancelled_orders: { $exists: false } },
              { cancelled_orders: { $lt: 3 } },
            ];
            break;
          case 1:
            calculatedMatch.completed_orders = { $eq: 1 };
            break;
          case 2:
            calculatedMatch.completed_orders = { $gte: 2, $lte: 5 };
            break;
          case 3:
            calculatedMatch.completed_orders = { $gte: 6, $lte: 10 };
            break;
          case 4:
            calculatedMatch.completed_orders = { $gte: 11 };
            break;
        }
      }

      // Order status filter
      if (queryParams.order_statuses) {
        calculatedMatch.completed_orders = {
          $gt: 0,
        };
      }

      // Product filter
      if (queryParams.product) {
        calculatedMatch.orders = {
          $elemMatch: {
            "items.product_variant_id": new mongoose.Types.ObjectId(
              queryParams.product
            ),
          },
        };
      }

      if (Object.keys(calculatedMatch).length > 0) {
        pipeline.push({ $match: calculatedMatch });
      }

      // Remove orders array after filtering (we'll refetch with full details later)
      pipeline.push({
        $project: {
          orders: 0,
          total_orders: 0,
          completed_orders: 0,
          cancelled_orders: 0,
          last_order_date: 0,
          total_order_amount: 0,
          success_rate: 0,
        },
      });
    }

    // ============================================================
    // STEP 3: $facet for Pagination + Full Data Fetch
    // ============================================================
    pipeline.push({
      $facet: {
        metadata: [{ $count: "total" }],
        data: [
          { $sort: { [queryParams.sort]: queryParams.order === "asc" ? 1 : -1 } },
          { $skip: skip },
          { $limit: limit },
          // NOW do expensive lookups ONLY on paginated subset
          // Full orders lookup with nested product details
          {
            $lookup: {
              from: "orders",
              localField: "_id",
              foreignField: "customer",
              as: "orders",
              pipeline: [
                {
                  $lookup: {
                    from: "orderitems",
                    localField: "_id",
                    foreignField: "order_id",
                    as: "items",
                    pipeline: [
                      {
                        $lookup: {
                          from: "productvariants",
                          localField: "product_variant_id",
                          foreignField: "_id",
                          as: "product_variant",
                          pipeline: [
                            {
                              $lookup: {
                                from: "products",
                                localField: "product_id",
                                foreignField: "_id",
                                as: "product",
                                pipeline: [
                                  {
                                    $project: {
                                      name: 1,
                                      title: 1,
                                      slug: 1,
                                    },
                                  },
                                ],
                              },
                            },
                            {
                              $project: {
                                SKU: 1,
                                product: { $arrayElemAt: ["$product", 0] },
                              },
                            },
                          ],
                        },
                      },
                      {
                        $project: {
                          product_variant_id: 1,
                          quantity: 1,
                          unit_price: 1,
                          product_variant: {
                            $arrayElemAt: ["$product_variant", 0],
                          },
                        },
                      },
                    ],
                  },
                },
                {
                  $project: {
                    order_status: 1,
                    createdAt: 1,
                    grand_total: 1,
                    district: 1,
                    items: 1,
                  },
                },
              ],
            },
          },
          // Calculate final metrics with full orders data
          {
            $addFields: {
              total_orders: { $size: "$orders" },
              completed_orders: {
                $size: {
                  $filter: {
                    input: "$orders",
                    cond: {
                      $in: [
                        "$$this.order_status",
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
                    cond: { $eq: ["$$this.order_status", "cancelled"] },
                  },
                },
              },
              success_rate: {
                $cond: [
                  { $gt: [{ $size: "$orders" }, 0] },
                  {
                    $multiply: [
                      {
                        $divide: [
                          {
                            $size: {
                              $filter: {
                                input: "$orders",
                                cond: {
                                  $in: [
                                    "$$this.order_status",
                                    [
                                      "delivered",
                                      "completed",
                                      "hand_delivery_completed",
                                    ],
                                  ],
                                },
                              },
                            },
                          },
                          { $size: "$orders" },
                        ],
                      },
                      100,
                    ],
                  },
                  0,
                ],
              },
              last_order_date: { $max: "$orders.createdAt" },
              total_order_amount: { $sum: "$orders.grand_total" },
              ordered_products: {
                $reduce: {
                  input: "$orders",
                  initialValue: [],
                  in: {
                    $concatArrays: [
                      "$$value",
                      {
                        $map: {
                          input: "$$this.items",
                          as: "item",
                          in: {
                            product_variant_id: "$$item.product_variant_id",
                            product_name: {
                              $ifNull: [
                                "$$item.product_variant.product.name",
                                {
                                  $ifNull: [
                                    "$$item.product_variant.product.title",
                                    "Unknown Product",
                                  ],
                                },
                              ],
                            },
                            sku: {
                              $ifNull: ["$$item.product_variant.SKU", "N/A"],
                            },
                            quantity: "$$item.quantity",
                            unit_price: "$$item.unit_price",
                            order_date: "$$this.createdAt",
                            order_status: "$$this.order_status",
                          },
                        },
                      },
                    ],
                  },
                },
              },
            },
          },
          // Lookup customer tags
          {
            $lookup: {
              from: "customertags",
              localField: "customer_tag",
              foreignField: "_id",
              as: "tag_info",
            },
          },
        ],
      },
    });

    // Execute aggregation
    const startTime = Date.now();
    console.log("[Customers API] Executing OPTIMIZED aggregation...");

    const result = await CustomerModel.aggregate(pipeline, {
      allowDiskUse: true,
    });

    const duration = Date.now() - startTime;
    console.log(`[Customers API] Aggregation completed in ${duration}ms`);

    const customers = result[0]?.data || [];
    const total = result[0]?.metadata?.[0]?.total || 0;

    console.log(`[Customers API] Results: ${customers.length} customers, Total: ${total}`);

    // Format response data
    const formattedCustomers = customers.map(formatCustomerData);

    const response = {
      customers: formattedCustomers,
      pagination: {
        page: queryParams.page,
        limit: queryParams.limit,
        total,
        totalPages: Math.ceil(total / queryParams.limit),
        hasNext: queryParams.page * queryParams.limit < total,
        hasPrev: queryParams.page > 1,
      },
      filters: {
        search: queryParams.search || null,
        phone: queryParams.phone || null,
        created_date_range: {
          start: queryParams.created_start_date || null,
          end: queryParams.created_end_date || null,
        },
        last_order_date_range: {
          start: queryParams.last_order_start_date || null,
          end: queryParams.last_order_end_date || null,
        },
        order_count_range: {
          min: queryParams.min_orders || null,
          max: queryParams.max_orders || null,
        },
        order_statuses: queryParams.order_statuses?.split(",") || null,
        product: queryParams.product || null,
        courier_success_rate: queryParams.courier_success_rate,
        customer_type: queryParams.customer_type,
        tag: queryParams.tag || null,
        district: queryParams.district || null,
        order_amount_range: {
          min: queryParams.min_order_amount || null,
          max: queryParams.max_order_amount || null,
        },
      },
    };
    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

// Validation schema for customer creation
const createCustomerSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  phone: z.string().min(10, "Phone must be at least 10 digits").max(20),
  alternative_phone: z.string().min(10).max(20).optional().or(z.literal("")),
  email: z.string().email("Invalid email format").optional().or(z.literal("")),
  address: z.string().min(1, "Address is required").max(500),
  district: z.string().min(1, "District is required").max(100),
  customer_tag: z.string().optional(),
  notes: z.string().max(1000).optional(),
});

// POST - Create new customer
export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.CUSTOMER.CREATE]);
  if (denied) return denied;

  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const body = await request.json();
    const validatedData = createCustomerSchema.parse(body);

    await connectToDatabase();

    // Check if phone already exists
    const phoneExists = await CustomerModel.findOne({
      phone: validatedData.phone,
    });
    if (phoneExists) {
      return Response.json(
        { success: false, message: "Phone number already exists" },
        { status: 400 }
      );
    }

    // Check if email already exists (if provided)
    if (validatedData.email) {
      const emailExists = await CustomerModel.findOne({
        email: validatedData.email,
      });
      if (emailExists) {
        return Response.json(
          { success: false, message: "Email already exists" },
          { status: 400 }
        );
      }
    }

    // Validate customer tag if provided
    if (validatedData.customer_tag) {
      const { CustomerTagModel } = await import(
        "@/features/admin/generalSettings/customerTag/schema/customerTagModel"
      );
      const tagExists = await CustomerTagModel.findById(
        validatedData.customer_tag
      );
      if (!tagExists) {
        return Response.json(
          { success: false, message: "Customer tag not found" },
          { status: 400 }
        );
      }
    }

    const newCustomer = new CustomerModel(validatedData);
    await newCustomer.save();

    const populatedCustomer = await CustomerModel.findById(newCustomer._id)
      .populate("customer_tag", "name _id")
      .lean();

    return createSuccessResponse({
      customer: populatedCustomer,
      message: "Customer created successfully",
    });
  } catch (error) {
    console.error("Error creating customer:", error);

    if (error instanceof z.ZodError) {
      return Response.json(
        {
          success: false,
          message: "Validation error",
          errors: error.issues,
        },
        { status: 400 }
      );
    }

    return handleApiError(error);
  }
}

async function buildCustomerAggregationPipeline(queryParams: any) {
  const pipeline: any[] = [];

  // Basic match stage for customer filters
  const customerMatch: any = {};

  // Search by name or phone
  if (queryParams.search) {
    try {
      // Clean search term for phone matching (remove non-digits)
      const cleanSearch = queryParams.search.replace(/\D/g, "");

      // Escape ALL special regex characters to prevent regex errors
      const escapeRegex = (str: string) =>
        str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const escapedSearch = escapeRegex(queryParams.search);

      const searchConditions: any[] = [
        { name: { $regex: escapedSearch, $options: "i" } }, // Name search with escaped chars
      ];

      // Add phone searches if the search contains digits
      if (cleanSearch.length > 0) {
        searchConditions.push(
          { phone: { $regex: cleanSearch, $options: "i" } }, // Digit-only search
          { alternative_phone: { $regex: cleanSearch, $options: "i" } }, // Digit-only search
          { phone: queryParams.search }, // Exact match with original
          { alternative_phone: queryParams.search } // Exact match with original
        );
      } else {
        // If no digits, still search phone fields with escaped pattern
        searchConditions.push(
          { phone: { $regex: escapedSearch, $options: "i" } },
          { alternative_phone: { $regex: escapedSearch, $options: "i" } }
        );
      }

      customerMatch.$or = searchConditions;
    } catch (error) {
      console.error("Error building search query:", error);
      // If there's an error, just do a simple name search
      customerMatch.name = { $regex: queryParams.search, $options: "i" };
    }
  }

  // Phone search (exact match first, then partial match)
  if (queryParams.phone) {
    // Remove non-digit characters for flexible matching
    const cleanPhone = queryParams.phone.replace(/\D/g, "");

    // Escape special characters for regex, but remove + signs first
    const phoneForRegex = queryParams.phone.replace(/\+/g, "");
    const escapedPhone = phoneForRegex.replace(/[.*?^${}()|[\]\\]/g, "\\$&");

    // If there's already a search filter, we need to combine conditions
    if (customerMatch.$or) {
      customerMatch.$and = [
        { $or: customerMatch.$or },
        {
          $or: [
            { phone: queryParams.phone }, // Exact match with + symbol
            { alternative_phone: queryParams.phone }, // Exact match with + symbol
            { phone: cleanPhone }, // Exact match without + symbol (digits only)
            { alternative_phone: cleanPhone }, // Exact match without + symbol
            { phone: { $regex: escapedPhone, $options: "i" } }, // Partial match
            { alternative_phone: { $regex: escapedPhone, $options: "i" } }, // Partial match
            { phone: { $regex: cleanPhone, $options: "i" } }, // Partial match digits only
            { alternative_phone: { $regex: cleanPhone, $options: "i" } }, // Partial match digits only
          ],
        },
      ];
      delete customerMatch.$or;
    } else {
      customerMatch.$or = [
        { phone: queryParams.phone }, // Exact match with + symbol
        { alternative_phone: queryParams.phone }, // Exact match with + symbol
        { phone: cleanPhone }, // Exact match without + symbol (digits only)
        { alternative_phone: cleanPhone }, // Exact match without + symbol
        { phone: { $regex: escapedPhone, $options: "i" } }, // Partial match
        { alternative_phone: { $regex: escapedPhone, $options: "i" } }, // Partial match
        { phone: { $regex: cleanPhone, $options: "i" } }, // Partial match digits only
        { alternative_phone: { $regex: cleanPhone, $options: "i" } }, // Partial match digits only
      ];
    }
  }

  // Customer creation date filter
  if (queryParams.created_start_date || queryParams.created_end_date) {
    customerMatch.createdAt = {};
    if (queryParams.created_start_date) {
      const startDate = new Date(queryParams.created_start_date);
      startDate.setHours(0, 0, 0, 0); // Start of day
      customerMatch.createdAt.$gte = startDate;
    }
    if (queryParams.created_end_date) {
      const endDate = new Date(queryParams.created_end_date);
      endDate.setHours(23, 59, 59, 999); // End of day
      customerMatch.createdAt.$lte = endDate;
    }
  }

  // District filter (customer's district, not order's district)
  if (queryParams.district) {
    customerMatch.district = queryParams.district;
  }

  if (Object.keys(customerMatch).length > 0) {
    pipeline.push({ $match: customerMatch });
  }

  // Lookup orders and calculate metrics
  pipeline.push({
    $lookup: {
      from: "orders",
      localField: "_id",
      foreignField: "customer",
      as: "orders",
      pipeline: [
        {
          $lookup: {
            from: "orderitems",
            localField: "_id",
            foreignField: "order_id",
            as: "items",
            pipeline: [
              {
                $lookup: {
                  from: "productvariants",
                  localField: "product_variant_id",
                  foreignField: "_id",
                  as: "product_variant",
                  pipeline: [
                    {
                      $lookup: {
                        from: "products",
                        localField: "product_id",
                        foreignField: "_id",
                        as: "product",
                        pipeline: [
                          {
                            $project: {
                              name: 1,
                              title: 1, // Include title as fallback
                              slug: 1,
                            },
                          },
                        ],
                      },
                    },
                    {
                      $project: {
                        SKU: 1,
                        product: { $arrayElemAt: ["$product", 0] },
                      },
                    },
                  ],
                },
              },
              {
                $project: {
                  product_variant_id: 1,
                  quantity: 1,
                  unit_price: 1,
                  product_variant: { $arrayElemAt: ["$product_variant", 0] },
                },
              },
            ],
          },
        },
        {
          $project: {
            order_status: 1,
            createdAt: 1,
            grand_total: 1,
            district: 1,
            items: 1,
          },
        },
      ],
    },
  });

  // Add calculated fields
  pipeline.push({
    $addFields: {
      total_orders: { $size: "$orders" },
      completed_orders: {
        $size: {
          $filter: {
            input: "$orders",
            cond: {
              $in: [
                "$$this.order_status",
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
            cond: {
              $eq: ["$$this.order_status", "cancelled"],
            },
          },
        },
      },
      success_rate: {
        $cond: [
          { $gt: [{ $size: "$orders" }, 0] },
          {
            $multiply: [
              {
                $divide: [
                  {
                    $size: {
                      $filter: {
                        input: "$orders",
                        cond: {
                          $in: [
                            "$$this.order_status",
                            [
                              "delivered",
                              "completed",
                              "hand_delivery_completed",
                            ],
                          ],
                        },
                      },
                    },
                  },
                  { $size: "$orders" },
                ],
              },
              100,
            ],
          },
          0,
        ],
      },
      last_order_date: {
        $max: "$orders.createdAt",
      },
      total_order_amount: {
        $sum: "$orders.grand_total",
      },
      ordered_products: {
        $reduce: {
          input: "$orders",
          initialValue: [],
          in: {
            $concatArrays: [
              "$$value",
              {
                $map: {
                  input: "$$this.items",
                  as: "item",
                  in: {
                    product_variant_id: "$$item.product_variant_id",
                    product_name: {
                      $ifNull: [
                        "$$item.product_variant.product.name",
                        {
                          $ifNull: [
                            "$$item.product_variant.product.title",
                            "Unknown Product",
                          ],
                        },
                      ],
                    },
                    sku: { $ifNull: ["$$item.product_variant.SKU", "N/A"] },
                    quantity: "$$item.quantity",
                    unit_price: "$$item.unit_price",
                    order_date: "$$this.createdAt",
                    order_status: "$$this.order_status",
                  },
                },
              },
            ],
          },
        },
      },
    },
  });

  // Apply filters based on calculated fields
  const calculatedMatch: any = {};

  // Order count filters
  if (queryParams.min_orders !== undefined) {
    calculatedMatch.total_orders = { $gte: queryParams.min_orders };
  }
  if (queryParams.max_orders !== undefined) {
    calculatedMatch.total_orders = {
      ...calculatedMatch.total_orders,
      $lte: queryParams.max_orders,
    };
  }

  // Last order date filter
  if (queryParams.last_order_start_date || queryParams.last_order_end_date) {
    calculatedMatch.last_order_date = {};
    if (queryParams.last_order_start_date) {
      const startDate = new Date(queryParams.last_order_start_date);
      startDate.setHours(0, 0, 0, 0); // Start of day
      calculatedMatch.last_order_date.$gte = startDate;
    }
    if (queryParams.last_order_end_date) {
      const endDate = new Date(queryParams.last_order_end_date);
      endDate.setHours(23, 59, 59, 999); // End of day
      calculatedMatch.last_order_date.$lte = endDate;
    }
  }

  // Success rate filter
  if (queryParams.courier_success_rate !== "all") {
    const rate = parseInt(queryParams.courier_success_rate.replace("gt_", ""));
    if (queryParams.courier_success_rate === "100") {
      calculatedMatch.success_rate = 100;
    } else {
      calculatedMatch.success_rate = { $gt: rate };
    }
  }

  // Customer type filter (repeat customers have more than 1 order)
  if (queryParams.customer_type === "repeat") {
    calculatedMatch.total_orders = { $gt: 1 };
  }

  // Order amount filters
  if (queryParams.min_order_amount !== undefined) {
    calculatedMatch.total_order_amount = { $gte: queryParams.min_order_amount };
  }
  if (queryParams.max_order_amount !== undefined) {
    calculatedMatch.total_order_amount = {
      ...calculatedMatch.total_order_amount,
      $lte: queryParams.max_order_amount,
    };
  }

  // Level filter based on completed and cancelled orders
  if (queryParams.level && queryParams.level !== "all") {
    const level = parseInt(queryParams.level);
    switch (level) {
      case -1: // Fraud (0 completed, 3+ cancelled orders)
        calculatedMatch.completed_orders = { $eq: 0 };
        calculatedMatch.cancelled_orders = { $gte: 3 };
        break;
      case 0: // New (0 completed orders)
        calculatedMatch.completed_orders = { $eq: 0 };
        calculatedMatch.$or = [
          { cancelled_orders: { $exists: false } },
          { cancelled_orders: { $lt: 3 } },
        ];
        break;
      case 1: // Regular (1 completed order)
        calculatedMatch.completed_orders = { $eq: 1 };
        break;
      case 2: // Silver (2-5 completed orders)
        calculatedMatch.completed_orders = { $gte: 2, $lte: 5 };
        break;
      case 3: // Gold (6-10 completed orders)
        calculatedMatch.completed_orders = { $gte: 6, $lte: 10 };
        break;
      case 4: // Platinum (11+ completed orders)
        calculatedMatch.completed_orders = { $gte: 11 };
        break;
    }
  }

  if (Object.keys(calculatedMatch).length > 0) {
    pipeline.push({ $match: calculatedMatch });
  }

  // Additional complex filters that require order-level filtering
  if (queryParams.order_statuses || queryParams.product) {
    pipeline.push({
      $addFields: {
        filtered_orders: {
          $filter: {
            input: "$orders",
            cond: {
              $and: [
                // Order status filter
                queryParams.order_statuses
                  ? {
                      $in: [
                        "$$this.order_status",
                        queryParams.order_statuses.split(","),
                      ],
                    }
                  : true,

                // Product filter (check if any order item contains the product)
                queryParams.product
                  ? {
                      $anyElementTrue: {
                        $map: {
                          input: "$$this.items",
                          as: "item",
                          in: {
                            $eq: [
                              "$$item.product_variant_id",
                              new mongoose.Types.ObjectId(queryParams.product),
                            ],
                          },
                        },
                      },
                    }
                  : true,
              ],
            },
          },
        },
      },
    });

    // If we're filtering by these criteria, only include customers who have matching orders
    if (queryParams.order_statuses || queryParams.product) {
      pipeline.push({
        $match: {
          filtered_orders: { $ne: [] },
        },
      });
    }
  }

  // Lookup customer tags
  pipeline.push({
    $lookup: {
      from: "customertags",
      localField: "customer_tag",
      foreignField: "_id",
      as: "tag_info",
    },
  });

  // Tag filter
  if (queryParams.tag && queryParams.tag !== "all") {
    if (queryParams.tag === "no_tag") {
      pipeline.push({
        $match: {
          $or: [{ customer_tag: { $exists: false } }, { customer_tag: null }],
        },
      });
    } else {
      pipeline.push({
        $match: {
          customer_tag: new mongoose.Types.ObjectId(queryParams.tag),
        },
      });
    }
  }

  // Sort stage with phone match priority
  const sortStage: any = {};

  // If phone search is active, prioritize exact matches
  if (queryParams.phone) {
    pipeline.push({
      $addFields: {
        phoneMatchScore: {
          $cond: [
            {
              $or: [
                { $eq: ["$phone", queryParams.phone] },
                { $eq: ["$alternative_phone", queryParams.phone] },
              ],
            },
            1, // Exact match gets score 1
            0, // Partial match gets score 0
          ],
        },
      },
    });
    sortStage.phoneMatchScore = -1; // Sort by match score first (exact matches first)
  }

  sortStage[queryParams.sort] = queryParams.order === "asc" ? 1 : -1;
  pipeline.push({ $sort: sortStage });

  return pipeline;
}

function formatCustomerData(customer: any) {
  const completedOrders = customer.completed_orders || 0;
  const cancelledOrders = customer.cancelled_orders || 0;
  const totalOrders = customer.total_orders || 0;
  const successRate =
    totalOrders > 0
      ? ((completedOrders / totalOrders) * 100).toFixed(1)
      : "0.0";

  // Format ordered products with proper structure
  const formattedOrderedProducts = (customer.ordered_products || []).map(
    (product: any) => ({
      product_variant_id: product.product_variant_id,
      product_name: product.product_name || "Unknown Product",
      sku: product.sku || "N/A",
      quantity: product.quantity || 0,
      unit_price: product.unit_price || 0,
      order_date: product.order_date,
      order_status: product.order_status,
      formatted_date: product.order_date
        ? new Date(product.order_date).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })
        : "N/A",
    })
  );

  return {
    customer_id: customer._id,
    customer_info: {
      name: customer.name,
      phone: customer.phone,
      alternative_phone: customer.alternative_phone || null,
      email: customer.email || null,
      address: customer.address || null,
      district: customer.district || null,
    },
    orders: {
      total: totalOrders,
      completed: completedOrders,
      cancelled: cancelledOrders,
      success_rate: `${successRate}%`,
      success_rate_text: `${completedOrders}/${totalOrders} orders completed`,
    },
    ordered_products: formattedOrderedProducts,
    tags: customer.tag_info || [],
    notes: customer.notes || null,
    status: customer.status,
    joined: customer.joined,
    last_order_date: customer.last_order_date || null,
    total_order_amount: customer.total_order_amount || 0,
    created_at: customer.createdAt,
    updated_at: customer.updatedAt,
  };
}

async function handleSummaryRequest() {
  const currentMonth = new Date();
  currentMonth.setDate(1);
  currentMonth.setHours(0, 0, 0, 0);

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [
    totalCustomers,
    activeCustomers,
    repeatCustomers,
    currentMonthCustomers,
    recentCustomers,
    topDistricts,
    customersByStatus,
  ] = await Promise.all([
    CustomerModel.countDocuments(),
    CustomerModel.countDocuments({ status: "active" }),
    CustomerModel.countDocuments({ total_order: { $gt: 1 } }),
    CustomerModel.countDocuments({ createdAt: { $gte: currentMonth } }),
    CustomerModel.countDocuments({ createdAt: { $gte: thirtyDaysAgo } }),
    CustomerModel.aggregate([
      { $group: { _id: "$district", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    CustomerModel.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const summaryData = {
    total_customers: totalCustomers,
    active_customers: activeCustomers,
    repeat_customers: repeatCustomers,
    current_month_customers: currentMonthCustomers,
    recent_customers: recentCustomers,
    top_districts: topDistricts,
    customers_by_status: customersByStatus,
  };

  return createSuccessResponse(summaryData);
}
