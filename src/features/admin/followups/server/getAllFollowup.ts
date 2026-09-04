"use server";

import { connectToDatabase } from "@/database/db";
import type { IFollowUpFilters } from "../types";
import { startOfDay, endOfDay } from "date-fns";
import mongoose from "mongoose";
import { getServerAuthSession } from "@/lib/authOptions";

// Import models from centralized models file to ensure they're registered
import { CustomerModel, FollowUpModel } from "@/database/models";
import { reconcileNextBirthdayFollowUps } from "./birthdayFollowupService";
import { verifyAndCreateMissingFollowUps } from "./autoCreateFollowup";

interface IGetAllFollowupsResponse {
  success: boolean;
  data?: {
    followups: any[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
      hasNext: boolean;
      hasPrev: boolean;
    };
  };
  error?: string;
}

let lastReconciliationAt = 0;
let reconciliationPromise: Promise<void> | null = null;

async function reconcileFollowUpsIfNeeded(): Promise<void> {
  const fifteenMinutes = 15 * 60 * 1000;
  if (Date.now() - lastReconciliationAt < fifteenMinutes) return;
  if (!reconciliationPromise) {
    reconciliationPromise = Promise.allSettled([
      reconcileNextBirthdayFollowUps(),
      verifyAndCreateMissingFollowUps(),
    ])
      .then((results) => {
        for (const result of results) {
          if (result.status === "rejected")
            console.error("Follow-up reconciliation failed:", result.reason);
        }
        lastReconciliationAt = Date.now();
      })
      .finally(() => {
        reconciliationPromise = null;
      });
  }
  await reconciliationPromise;
}

/**
 * Get all follow-ups with filtering and pagination
 * @param filters - Filter and pagination parameters
 * @returns Follow-up records with pagination info
 */
export async function getAllFollowup(
  filters: IFollowUpFilters = {},
): Promise<IGetAllFollowupsResponse> {
  try {
    const {
      followup_date_from,
      followup_date_to,
      delivered_at,
      status,
      product,
      employee,
      tag,
      search,
      skip_followup,
      is_birthday_followup,
      page = 1,
      limit = 20,
    } = filters;

    await connectToDatabase();

    // Get current session to check user role
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      throw new Error("Unauthorized: Please log in to continue");
    }

    // No deployment cron is required. Every authenticated visit repairs missing
    // birthday reminders and pre-creates the next occurrence.
    // Also backfill status changes that came through legacy imports/webhooks.
    // A bounded batch and short in-process cache keep page latency predictable.
    await reconcileFollowUpsIfNeeded();

    const currentUser = session.user as any;
    const isSuperAdmin =
      currentUser.role === "superadmin" || currentUser.role === "masteradmin";

    // Build query object
    const query: any = {};

    // If not superadmin, restrict to assigned followups only
    if (!isSuperAdmin) {
      query.assigned_to = new mongoose.Types.ObjectId(currentUser._id);
    }

    // Default filter: Today's date on schedule_date
    if (!followup_date_from && !followup_date_to) {
      const today = new Date();
      query.schedule_date = {
        $gte: startOfDay(today),
        $lte: endOfDay(today),
      };
    } else {
      // Date range filtering on schedule_date
      if (followup_date_from || followup_date_to) {
        query.schedule_date = {};
        if (followup_date_from) {
          query.schedule_date.$gte = startOfDay(new Date(followup_date_from));
        }
        if (followup_date_to) {
          query.schedule_date.$lte = endOfDay(new Date(followup_date_to));
        }
      }
    }

    // Delivered_at filter (maps to createdAt)
    if (delivered_at && delivered_at !== "all") {
      const now = new Date();
      switch (delivered_at) {
        case "today":
          query.createdAt = {
            $gte: startOfDay(now),
            $lte: endOfDay(now),
          };
          break;

        case "yesterday":
          const yesterday = new Date(now);
          yesterday.setDate(yesterday.getDate() - 1);
          query.createdAt = {
            $gte: startOfDay(yesterday),
            $lte: endOfDay(yesterday),
          };
          break;

        case "last_7_days":
          const sevenDaysAgo = new Date(now);
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          query.createdAt = {
            $gte: startOfDay(sevenDaysAgo),
            $lte: endOfDay(now),
          };
          break;

        case "last_30_days":
          const thirtyDaysAgo = new Date(now);
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          query.createdAt = {
            $gte: startOfDay(thirtyDaysAgo),
            $lte: endOfDay(now),
          };
          break;

        default:
          // If it's a specific date string (YYYY-MM-DD format)
          try {
            const specificDate = new Date(delivered_at);
            if (!isNaN(specificDate.getTime())) {
              query.createdAt = {
                $gte: startOfDay(specificDate),
                $lte: endOfDay(specificDate),
              };
            }
          } catch (error) {
            console.warn("Invalid delivered_at date:", delivered_at);
          }
          break;
      }
    }

    // Status filter
    if (status && status !== "all") {
      query.status = status;
    }

    // Employee filter (assigned_to)
    if (employee && employee !== "all") {
      query.assigned_to = new mongoose.Types.ObjectId(employee);
    }

    // Tag filter
    if (tag && tag !== "all") {
      query.tag = new mongoose.Types.ObjectId(tag);
    }

    // Skip follow-up filter (Phase 6)
    if (skip_followup && skip_followup !== "all") {
      if (skip_followup === "skipped") {
        query.skip_followup = true;
      } else if (skip_followup === "active") {
        query.skip_followup = false;
      }
    }

    // Birthday follow-up filter (Phase 6)
    if (is_birthday_followup && is_birthday_followup !== "all") {
      if (is_birthday_followup === "birthday") {
        query.is_birthday_followup = true;
      } else if (is_birthday_followup === "regular") {
        query.is_birthday_followup = false;
      }
    }

    // Product filter via order_items.product_variant_id (requires aggregation)
    const useAggregation = !!product && product !== "all";

    let totalItems = 0;
    let followups: any[] = [];

    if (useAggregation) {
      // Build aggregation pipeline
      const pipeline: any[] = [
        // Match basic filters
        { $match: query },

        // Lookup order_items to get product_variant_id
        {
          $lookup: {
            from: "orderitems",
            localField: "order_items",
            foreignField: "_id",
            as: "order_items_details",
          },
        },

        // Filter by product variant
        {
          $match: {
            "order_items_details.product_variant_id":
              new mongoose.Types.ObjectId(product),
          },
        },

        // Lookup order (for invoice search)
        {
          $lookup: {
            from: "orders",
            localField: "order_id",
            foreignField: "_id",
            as: "order_id",
            pipeline: [{ $project: { invoice_id: 1, order_number: 1 } }],
          },
        },
        {
          $unwind: {
            path: "$order_id",
            preserveNullAndEmptyArrays: true,
          },
        },

        // Lookup customer
        {
          $lookup: {
            from: "customers",
            localField: "customer_id",
            foreignField: "_id",
            as: "customer_id",
          },
        },
        {
          $unwind: {
            path: "$customer_id",
            preserveNullAndEmptyArrays: true,
          },
        },

        // Lookup assigned_to (Admin)
        {
          $lookup: {
            from: "admins",
            localField: "assigned_to",
            foreignField: "_id",
            as: "assigned_to",
            pipeline: [{ $project: { name: 1, email: 1 } }],
          },
        },
        {
          $unwind: {
            path: "$assigned_to",
            preserveNullAndEmptyArrays: true,
          },
        },

        // Lookup tag
        {
          $lookup: {
            from: "customertags",
            localField: "tag",
            foreignField: "_id",
            as: "tag",
            pipeline: [{ $project: { name: 1, description: 1 } }],
          },
        },
        {
          $unwind: {
            path: "$tag",
            preserveNullAndEmptyArrays: true,
          },
        },

        // Lookup notes.added_by (Admin)
        {
          $lookup: {
            from: "admins",
            localField: "notes.added_by",
            foreignField: "_id",
            as: "notes_admins",
            pipeline: [{ $project: { name: 1, email: 1 } }],
          },
        },

        // Lookup order_items with product details
        {
          $lookup: {
            from: "orderitems",
            localField: "order_items",
            foreignField: "_id",
            as: "order_items",
            pipeline: [
              {
                $lookup: {
                  from: "productvariants",
                  localField: "product_variant_id",
                  foreignField: "_id",
                  as: "product_variant_id",
                  pipeline: [
                    {
                      $lookup: {
                        from: "products",
                        localField: "product_id",
                        foreignField: "_id",
                        as: "product_id",
                        pipeline: [{ $project: { title: 1, images: 1 } }],
                      },
                    },
                    {
                      $unwind: {
                        path: "$product_id",
                        preserveNullAndEmptyArrays: true,
                      },
                    },
                    {
                      $project: {
                        SKU: 1,
                        regular_price: 1,
                        special_price: 1,
                        image_url: 1,
                        product_id: 1,
                      },
                    },
                  ],
                },
              },
              {
                $unwind: {
                  path: "$product_variant_id",
                  preserveNullAndEmptyArrays: true,
                },
              },
              {
                $project: { product_variant_id: 1, quantity: 1, unit_price: 1 },
              },
            ],
          },
        },

        // Sort by schedule_date descending
        { $sort: { schedule_date: -1, createdAt: -1 } },
      ];

      // 🔍 IMPROVED SEARCH: Phone, Customer Name, Order Number
      if (search) {
        console.log("🔍 Aggregation searching for:", search);

        // Find position after order_id lookup
        const searchIndex = pipeline.findIndex(
          (p) => p.$unwind?.path === "$order_id",
        );
        if (searchIndex !== -1) {
          const cleanSearch = search.replace(/[^\w\s]/g, ""); // Remove special chars
          pipeline.splice(searchIndex + 1, 0, {
            $match: {
              $or: [
                { phone: { $regex: cleanSearch, $options: "i" } }, // Direct phone search
                { "customer_id.name": { $regex: search, $options: "i" } }, // Customer name
                { "order_id.invoice_id": { $regex: search, $options: "i" } }, // Invoice ID
                { "order_id.order_number": { $regex: search, $options: "i" } }, // Order number
              ],
            },
          });
          console.log("✅ Aggregation search added with 4 conditions");
        }
      }

      // Get total count
      const countPipeline = [...pipeline, { $count: "total" }];
      const countResult = await FollowUpModel.aggregate(countPipeline);
      totalItems = countResult[0]?.total || 0;

      // Add pagination
      const skip = (page - 1) * limit;
      pipeline.push({ $skip: skip }, { $limit: limit });

      // Execute aggregation
      followups = await FollowUpModel.aggregate(pipeline);
    } else {
      // Use regular query with population

      // 🔍 IMPROVED SEARCH: Phone, Customer Name, Order Number
      if (search) {
        console.log("🔍 Searching for:", search);

        const searchConditions: any[] = [];

        // 1. Search by phone number (directly in follow-ups) - clean the search term
        const cleanSearch = search.replace(/[^\w\s]/g, ""); // Remove special chars for better matching
        searchConditions.push({
          phone: { $regex: cleanSearch, $options: "i" },
        });

        // 2. Search by customer name (via customer_id lookup)
        const customers = await CustomerModel.find({
          name: { $regex: search, $options: "i" },
        }).select("_id");
        const customerIds = customers.map((c: any) => c._id);
        console.log(
          `👤 Found ${customerIds.length} customers matching name "${search}"`,
        );
        console.log(
          `   Customer IDs:`,
          customerIds.map((id: any) => id.toString()),
        );
        if (customerIds.length > 0) {
          searchConditions.push({ customer_id: { $in: customerIds } });
          console.log(`   ✅ Added customer_id condition to search`);
        }

        // 3. Search by order number/invoice (via order_id lookup) - use mongoose connection directly
        try {
          const database = mongoose.connection.db;
          if (!database) throw new Error("Database connection is not ready");
          const orders = await database
            .collection("orders")
            .find({
              $or: [
                { invoice_id: { $regex: search, $options: "i" } },
                { order_number: { $regex: search, $options: "i" } },
              ],
            })
            .project({ _id: 1 })
            .toArray();
          const orderIds = orders.map((o: any) => o._id);
          console.log(
            `📦 Found ${orderIds.length} orders matching invoice/order number "${search}"`,
          );
          console.log(
            `   Order IDs:`,
            orderIds.map((id: any) => id.toString()),
          );
          if (orderIds.length > 0) {
            searchConditions.push({ order_id: { $in: orderIds } });
            console.log(`   ✅ Added order_id condition to search`);
          }
        } catch (orderError) {
          console.warn("⚠️  Order search failed:", orderError);
        }

        // Apply OR condition with all search possibilities
        if (searchConditions.length > 0) {
          query.$or = searchConditions;
          console.log(
            "✅ Search query constructed with",
            searchConditions.length,
            "conditions",
          );
          console.log("   Query:", JSON.stringify(query, null, 2));
        } else {
          console.warn("⚠️  No search conditions were constructed!");
        }
      }

      // Get total count with logging
      console.log("🔍 Counting documents with query...");
      totalItems = await FollowUpModel.countDocuments(query);
      console.log(
        `   Found ${totalItems} total follow-ups matching query (with search and all filters)`,
      );

      // Build query with population
      const queryBuilder = FollowUpModel.find(query)
        .populate({
          path: "customer_id",
          select: "name phone email district address",
        })
        .populate({
          path: "assigned_to",
          select: "name email",
        })
        .populate({
          path: "tag",
          select: "name description",
        })
        .populate({
          path: "notes.added_by",
          select: "name email",
        })
        .populate({
          path: "order_items",
          select: "product_variant_id quantity unit_price",
          populate: {
            path: "product_variant_id",
            select: "SKU product_id regular_price special_price image_url",
            populate: {
              path: "product_id",
              select: "title images",
            },
          },
        })
        .sort({ schedule_date: -1, createdAt: -1 });

      // Apply pagination
      const skip = (page - 1) * limit;
      followups = await queryBuilder.skip(skip).limit(limit).lean();
    }

    // Calculate pagination info
    const totalPages = Math.ceil(totalItems / limit);
    const hasNext = page < totalPages;
    const hasPrev = page > 1;

    // ⚡ COURIER HISTORY MOVED TO FRONTEND
    // Courier history is now fetched on the frontend for better performance
    // See: CourierHistoryDisplay component in the UI

    return {
      success: true,
      data: {
        followups: JSON.parse(JSON.stringify(followups)),
        pagination: {
          total: totalItems,
          page,
          limit,
          totalPages,
          hasNext,
          hasPrev,
        },
      },
    };
  } catch (error) {
    console.error("Error fetching follow-ups:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to fetch follow-ups",
    };
  }
}
