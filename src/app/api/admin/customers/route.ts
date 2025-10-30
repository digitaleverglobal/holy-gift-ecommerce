import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateSearchParams } from "@/utils/validation";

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

    // Handle summary request
    if (queryParams.summary === "true") {
      return await handleSummaryRequest();
    }

    // Build aggregation pipeline
    const pipeline = await buildCustomerAggregationPipeline(queryParams);

    // Execute aggregation
    const [results, totalResults] = await Promise.all([
      CustomerModel.aggregate([
        ...pipeline,
        { $skip: (queryParams.page - 1) * queryParams.limit },
        { $limit: queryParams.limit },
      ]),
      CustomerModel.aggregate([...pipeline, { $count: "total" }]),
    ]);

    const total = totalResults[0]?.total || 0;

    // Format response data
    const customers = results.map(formatCustomerData);

    const response = {
      customers,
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
      case -1: // Fraud (3+ cancelled orders)
        calculatedMatch.cancelled_orders = { $gte: 3 };
        break;
      case 0: // New (0-1 completed orders)
        calculatedMatch.completed_orders = { $lte: 1 };
        calculatedMatch.cancelled_orders = { $lt: 3 }; // Not fraud
        break;
      case 1: // Regular (2 completed orders)
        calculatedMatch.completed_orders = { $eq: 2 };
        calculatedMatch.cancelled_orders = { $lt: 3 }; // Not fraud
        break;
      case 2: // Silver (3-5 completed orders)
        calculatedMatch.completed_orders = { $gte: 3, $lte: 5 };
        calculatedMatch.cancelled_orders = { $lt: 3 }; // Not fraud
        break;
      case 3: // Gold (6-10 completed orders)
        calculatedMatch.completed_orders = { $gte: 6, $lte: 10 };
        calculatedMatch.cancelled_orders = { $lt: 3 }; // Not fraud
        break;
      case 4: // Platinum (11+ completed orders)
        calculatedMatch.completed_orders = { $gte: 11 };
        calculatedMatch.cancelled_orders = { $lt: 3 }; // Not fraud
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
