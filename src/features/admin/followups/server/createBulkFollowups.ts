"use server";

import { connectToDatabase } from "@/database/db";
import { OrderItemModel, OrderModel, FollowUpModel } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import mongoose from "mongoose";

interface ICreateBulkFollowupsParams {
  product_variant_id: string;
  schedule_date: string;
  notes?: string;
}

interface ICreateBulkFollowupsResponse {
  success: boolean;
  data?: {
    created_count: number;
    followups: any[];
  };
  error?: string;
}

/**
 * Creates bulk follow-ups for all orders containing a specific product variant
 * @param params - Product variant ID, schedule date, and optional notes
 * @returns Success response with created follow-ups count
 */
export async function createBulkFollowups(
  params: ICreateBulkFollowupsParams
): Promise<ICreateBulkFollowupsResponse> {
  try {
    const { product_variant_id, schedule_date, notes } = params;

    // Validate input
    if (!product_variant_id || !schedule_date) {
      return {
        success: false,
        error: "Product variant and schedule date are required",
      };
    }

    await connectToDatabase();

    // Get current session
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      return {
        success: false,
        error: "Unauthorized: Please log in to continue",
      };
    }

    const currentUser = session.user as any;

    // Find all order items with this product variant
    const orderItems = await OrderItemModel.find({
      product_variant_id: new mongoose.Types.ObjectId(product_variant_id),
    })
      .select("order_id")
      .lean();

    if (orderItems.length === 0) {
      return {
        success: false,
        error: "No orders found for this product variant",
      };
    }

    // Get unique order IDs
    const orderIds = [
      ...new Set(orderItems.map((item) => item.order_id.toString())),
    ];

    // Fetch order details with customer information
    const orders = await OrderModel.find({
      _id: { $in: orderIds.map((id) => new mongoose.Types.ObjectId(id)) },
    })
      .populate("customer", "name phone")
      .select("customer")
      .lean();

    if (orders.length === 0) {
      return {
        success: false,
        error: "No valid orders found",
      };
    }

    // Prepare follow-up documents
    const followupDocs = [];
    const scheduleDateObj = new Date(schedule_date);

    for (const order of orders) {
      const customer = order.customer as any;

      if (!customer || !customer.phone) {
        console.warn(`Skipping order ${order._id} - missing customer or phone`);
        continue;
      }

      // Check if a follow-up already exists for this customer and date
      const existingFollowup = await FollowUpModel.findOne({
        customer_id: customer._id,
        schedule_date: {
          $gte: new Date(scheduleDateObj.setHours(0, 0, 0, 0)),
          $lte: new Date(scheduleDateObj.setHours(23, 59, 59, 999)),
        },
      });

      if (existingFollowup) {
        console.warn(
          `Follow-up already exists for customer ${customer._id} on ${schedule_date}`
        );
        continue;
      }

      // Get order items for this order with the specified product variant
      const orderItemsForOrder = await OrderItemModel.find({
        order_id: order._id,
        product_variant_id: new mongoose.Types.ObjectId(product_variant_id),
      })
        .select("_id")
        .lean();

      const followupDoc = {
        customer_id: customer._id,
        phone: customer.phone,
        schedule_date: scheduleDateObj,
        status: "listed",
        notes: notes
          ? [
              {
                text: notes,
                added_by: new mongoose.Types.ObjectId(currentUser._id),
                added_at: new Date(),
              },
            ]
          : [],
        order_items: orderItemsForOrder.map((item) => item._id),
      };

      followupDocs.push(followupDoc);
    }

    if (followupDocs.length === 0) {
      return {
        success: false,
        error:
          "No follow-ups created. Either all customers already have follow-ups for this date or no valid orders found.",
      };
    }

    // Bulk insert follow-ups
    const createdFollowups = await FollowUpModel.insertMany(followupDocs);

    return {
      success: true,
      data: {
        created_count: createdFollowups.length,
        followups: JSON.parse(JSON.stringify(createdFollowups)),
      },
    };
  } catch (error) {
    console.error("Error creating bulk follow-ups:", error);
    return {
      success: false,
      error: (error as any)?.message || "Failed to create bulk follow-ups",
    };
  }
}
