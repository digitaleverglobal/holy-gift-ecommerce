"use server";

import { connectToDatabase } from "@/database/db";
import type { IFollowUpFilters } from "../types";
import { startOfDay, endOfDay, format } from "date-fns";
import mongoose from "mongoose";
import { assigneeCondition, followUpAccess } from "./followupAccess";

// Import models from centralized models file to ensure they're registered
import { CustomerModel, FollowUpModel } from "@/database/models";

interface IExportFollowupsResponse {
  success: boolean;
  data?: {
    followups: any[];
  };
  error?: string;
}

/**
 * Export follow-ups with filters (for Excel generation)
 * @param filters - Filter parameters
 * @returns Follow-up records for export
 */
export async function exportFollowups(
  filters: IFollowUpFilters = {}
): Promise<IExportFollowupsResponse> {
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
    } = filters;

    // Same access rule as the list (this used to have no check at all)
    const access = await followUpAccess();
    if (!access.allowed) return { success: false, error: access.error };

    await connectToDatabase();

    // Build query object (same as getAllFollowup but without pagination)
    const query: any = {};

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

    // Own follow-ups only, unless allowed to see everyone's; the employee
    // filter can narrow but never widen that
    const assignee = assigneeCondition(access, employee);
    if (assignee) query.assigned_to = assignee;

    // Tag filter
    if (tag && tag !== "all") {
      query.tag = tag;
    }

    // Product filter via order_items.product_variant_id (requires aggregation)
    const useAggregation = !!product && product !== "all";

    let followups: any[] = [];

    if (useAggregation) {
      // Build aggregation pipeline (same as getAllFollowup but without pagination)
      const pipeline: any[] = [
        // Match basic filters
        { $match: query },

        // Lookup order_items to get product_variant_id
        {
          $lookup: {
            from: "order_items",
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

        // Lookup order_items with product details
        {
          $lookup: {
            from: "order_items",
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

      // Execute aggregation (no limit for export)
      followups = await FollowUpModel.aggregate(pipeline);
    } else {
      // Use regular query with population (no limit for export)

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
            },
          };
        }
      }

      // Build query with population
      followups = await FollowUpModel.find(query)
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
        .sort({ schedule_date: -1, createdAt: -1 })
        .lean();
    }

    // Transform data for Excel export
    const exportData = followups.map((followup: any) => {
      const customer = followup.customer_id || {};
      const assignedTo = followup.assigned_to || {};
      const tag = followup.tag || {};

      // Get product names from order_items
      const products =
        followup.order_items
          ?.map((item: any) => {
            const variant = item.product_variant_id;
            const product = variant?.product_id;
            return product?.title || variant?.SKU || "Unknown";
          })
          .join(", ") || "N/A";

      // Get latest note
      const latestNote = followup.notes?.[0]?.text || "N/A";

      return {
        "Follow-up ID": followup._id?.toString() || "",
        "Customer Name": customer.name || "N/A",
        "Customer Phone": customer.phone || "N/A",
        District: customer.district || "N/A",
        Address: customer.address || "N/A",
        Products: products,
        "Schedule Date": followup.schedule_date
          ? format(new Date(followup.schedule_date), "yyyy-MM-dd HH:mm")
          : "N/A",
        Status: followup.status || "N/A",
        "SMS Status": followup.sms_status || "N/A",
        "SMS Sent At": followup.sms_sent_at
          ? format(new Date(followup.sms_sent_at), "yyyy-MM-dd HH:mm")
          : "N/A",
        "Assigned To": assignedTo.name || assignedTo.email || "N/A",
        Tag: tag.name || "N/A",
        "Latest Note": latestNote,
        "Created At": followup.createdAt
          ? format(new Date(followup.createdAt), "yyyy-MM-dd HH:mm")
          : "N/A",
      };
    });

    return {
      success: true,
      data: {
        followups: JSON.parse(JSON.stringify(exportData)),
      },
    };
  } catch (error) {
    console.error("Error exporting follow-ups:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to export follow-ups",
    };
  }
}
