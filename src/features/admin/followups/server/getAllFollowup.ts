"use server";

import { connectToDatabase } from "@/database/db";
import type { IFollowUpFilters } from "../types";
import { startOfDay, endOfDay } from "date-fns";
import mongoose from "mongoose";
import { getServerAuthSession } from "@/lib/authOptions";
import { fetchCourierHistory } from "@/app/api/admin/order-management/route";

// Import models from centralized models file to ensure they're registered
import { CustomerModel, FollowUpModel } from "@/database/models";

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

/**
 * Get all follow-ups with filtering and pagination
 * @param filters - Filter and pagination parameters
 * @returns Follow-up records with pagination info
 */
export async function getAllFollowup(
  filters: IFollowUpFilters = {}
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
      page = 1,
      limit = 20,
    } = filters;

    await connectToDatabase();

    // Get current session to check user role
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      throw new Error("Unauthorized: Please log in to continue");
    }

    const currentUser = session.user as any;
    const isSuperAdmin = currentUser.role === "superadmin";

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

      // Search filter (customer name or phone) - add after customer lookup
      if (search) {
        const searchIndex = pipeline.findIndex(
          (p) => p.$unwind?.path === "$customer_id"
        );
        if (searchIndex !== -1) {
          pipeline.splice(searchIndex + 1, 0, {
            $match: {
              $or: [
                { "customer_id.name": { $regex: search, $options: "i" } },
                { "customer_id.phone": { $regex: search, $options: "i" } },
              ],
            },
          });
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

      // Search filter (customer name or phone)
      if (search) {
        const customers = await CustomerModel.find({
          $or: [
            { name: { $regex: search, $options: "i" } },
            { phone: { $regex: search, $options: "i" } },
          ],
        }).select("_id");
        const customerIds = customers.map((c: any) => c._id);
        if (customerIds.length > 0) {
          query.customer_id = { $in: customerIds };
        } else {
          // No customers found, return empty result
          return {
            success: true,
            data: {
              followups: [],
              pagination: {
                total: 0,
                page,
                limit,
                totalPages: 0,
                hasNext: false,
                hasPrev: false,
              },
            },
          };
        }
      }

      // Get total count
      totalItems = await FollowUpModel.countDocuments(query);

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

    // Add courier history for each followup
    const followupsWithCourierHistory = await (async () => {
      // Step 1: collect unique phones
      const uniquePhones = Array.from(
        new Set(
          followups
            .map((f: any) => f.customer_id?.phone)
            .filter(Boolean) as string[]
        )
      );

      // Step 2: fetch courier history in parallel, store in a map
      const historyMap = new Map<string, any>();
      await Promise.all(
        uniquePhones.map(async (phone) => {
          const history = await fetchCourierHistory(phone);
          historyMap.set(phone, history);
        })
      );

      // Step 3: map back to followups
      return followups.map((followup: any) => {
        const phone = followup.customer_id?.phone;
        if (!phone) return followup;

        const courierHistory = historyMap.get(phone);
        return courierHistory?.mobile_number
          ? { ...followup, courier_history: courierHistory }
          : followup;
      });
    })();

    return {
      success: true,
      data: {
        followups: JSON.parse(JSON.stringify(followupsWithCourierHistory)),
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
