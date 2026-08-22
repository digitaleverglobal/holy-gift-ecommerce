"use server";

import { connectToDatabase } from "@/database/db";
import { FollowUpModel } from "@/features/admin/followups/schema/followUpSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { Types } from "mongoose";

/**
 * Get detailed information about a specific follow-up
 * Server action that calls the database directly
 */
export async function getFollowupDetails(followupId: string) {
  try {
    // Get the current user session (server action has access to session)
    const session = await getServerAuthSession();

    if (!session || !session.user) {
      return {
        success: false,
        error: "Unauthorized: Please log in to view follow-up details",
      };
    }

    const currentUser = session.user as any;

    // Check authorization
    if (!["superadmin", "admin", "employee"].includes(currentUser.role)) {
      return {
        success: false,
        error: "Forbidden: You don't have permission to view follow-up details",
      };
    }

    // Validate follow-up ID
    if (!Types.ObjectId.isValid(followupId)) {
      return {
        success: false,
        error: "Invalid follow-up ID",
      };
    }

    await connectToDatabase();

    // Find the follow-up with populated fields (same as API route)
    const followup = await FollowUpModel.findById(followupId)
      .populate([
        {
          path: "customer_id",
          select: "name phone email date_of_birth status address",
        },
        {
          path: "assigned_to",
          select: "name email role",
        },
        {
          path: "order_items.product_variant_id",
          populate: {
            path: "product_id",
            select: "title images SKU",
          },
        },
        {
          path: "order_id",
          select: "order_number total_amount status",
        },
        {
          path: "notes.added_by",
          select: "name email",
        },
        {
          path: "customer_notes.added_by",
          select: "name email",
        },
        {
          path: "skip_created_by",
          select: "name email",
        },
        {
          path: "tag",
          select: "name color",
        },
      ])
      .lean();

    if (!followup) {
      return {
        success: false,
        error: "Follow-up not found",
      };
    }

    // Transform the data for the response (serialize MongoDB objects)
    const followupDetails = {
      _id: followup._id.toString(),
      customer: followup.customer_id ? {
        _id: followup.customer_id._id.toString(),
        name: followup.customer_id.name,
        phone: followup.customer_id.phone,
        email: followup.customer_id.email,
        date_of_birth: followup.customer_id.date_of_birth ? new Date(followup.customer_id.date_of_birth).toISOString() : undefined,
        status: followup.customer_id.status,
        address: followup.customer_id.address,
      } : null,
      phone: followup.phone,
      schedule_date: followup.schedule_date ? new Date(followup.schedule_date).toISOString() : null,
      delivered_at: followup.delivered_at ? new Date(followup.delivered_at).toISOString() : null,
      status: followup.status,
      assigned_to: followup.assigned_to ? {
        _id: followup.assigned_to._id.toString(),
        name: followup.assigned_to.name,
        email: followup.assigned_to.email,
        role: followup.assigned_to.role,
      } : null,
      assigned_at: followup.assigned_at ? new Date(followup.assigned_at).toISOString() : null,
      tag: followup.tag ? {
        _id: followup.tag._id.toString(),
        name: followup.tag.name,
        color: followup.tag.color,
      } : null,
      notes: followup.notes?.map(note => ({
        text: note.text,
        added_by: note.added_by ? {
          name: note.added_by.name,
          email: note.added_by.email,
        } : null,
        added_at: note.added_at ? new Date(note.added_at).toISOString() : null,
      })) || [],
      customer_notes: followup.customer_notes?.map(note => ({
        text: note.text,
        added_by: note.added_by ? {
          name: note.added_by.name,
          email: note.added_by.email,
        } : null,
        added_at: note.added_at ? new Date(note.added_at).toISOString() : null,
      })) || [],
      order_items: followup.order_items?.map(item => ({
        _id: item._id.toString(),
        quantity: item.quantity,
        unit_price: item.unit_price,
        product_variant_id: item.product_variant_id ? {
          _id: item.product_variant_id._id?.toString(),
          product_id: item.product_variant_id.product_id ? {
            title: item.product_variant_id.product_id.title,
            images: item.product_variant_id.product_id.images,
            SKU: item.product_variant_id.product_id.SKU,
          } : null,
        } : null,
      })) || [],
      order_id: followup.order_id ? {
        _id: followup.order_id._id.toString(),
        order_number: followup.order_id.order_number,
        total_amount: followup.order_id.total_amount,
        status: followup.order_id.status,
      } : null,
      sms_status: followup.sms_status,
      sms_sent_at: followup.sms_sent_at ? new Date(followup.sms_sent_at).toISOString() : null,
      created_at: followup.created_at ? new Date(followup.created_at).toISOString() : null,
      updated_at: followup.updated_at ? new Date(followup.updated_at).toISOString() : null,
      // Birthday tracking fields
      is_birthday_followup: followup.is_birthday_followup,
      birthday_alert_sent: followup.birthday_alert_sent,
      birthday_alert_date: followup.birthday_alert_date ? new Date(followup.birthday_alert_date).toISOString() : null,
      // Skip follow-up fields
      skip_followup: followup.skip_followup,
      skip_reason: followup.skip_reason,
      skip_date: followup.skip_date ? new Date(followup.skip_date).toISOString() : null,
      skip_created_by: followup.skip_created_by ? {
        _id: followup.skip_created_by._id.toString(),
        name: followup.skip_created_by.name,
      } : null,
      // Activity log
      activity_log: followup.activity_log?.map(log => ({
        ...log,
        timestamp: log.timestamp ? new Date(log.timestamp).toISOString() : null,
      })) || [],
    };

    return {
      success: true,
      data: followupDetails,
    };
  } catch (error) {
    console.error("Error getting follow-up details:", error);
    return {
      success: false,
      error: "Failed to fetch follow-up details. Please try again.",
    };
  }
}
