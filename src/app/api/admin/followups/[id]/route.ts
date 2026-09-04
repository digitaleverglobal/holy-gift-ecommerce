import { connectToDatabase } from "@/database/db";
import { FollowUpModel } from "@/features/admin/followups/schema/followUpSchema";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import {
  AuthenticationError,
  NotFoundError,
  AuthorizationError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { NextRequest } from "next/server";
import { Types } from "mongoose";

/**
 * GET - Get detailed information about a specific follow-up
 * Returns comprehensive data including customer info, order items, notes, etc.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Get current user session
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      throw new AuthenticationError("Unauthorized");
    }

    const currentUser = token.user as any;

    // Allow superadmin, admin, and employee to view follow-up details
    if (!["superadmin", "admin", "employee"].includes(currentUser.role)) {
      throw new AuthorizationError(
        "Only authorized staff can view follow-up details"
      );
    }

    await connectToDatabase();

    const { id } = await params;

    // Validate follow-up ID
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundError("Invalid follow-up ID");
    }

    // Find the follow-up with populated fields
    const followup = await FollowUpModel.findById(id)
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
      throw new NotFoundError("Follow-up not found");
    }

    // Transform the data for the response
    const followupDetails = {
      _id: followup._id,
      customer: followup.customer_id,
      phone: followup.phone,
      schedule_date: followup.schedule_date,
      delivered_at: followup.delivered_at,
      status: followup.status,
      assigned_to: followup.assigned_to,
      assigned_at: followup.assigned_at,
      tag: followup.tag,
      notes: followup.notes,
      customer_notes: followup.customer_notes,
      order_items: followup.order_items,
      order_id: followup.order_id,
      sms_status: followup.sms_status,
      sms_sent_at: followup.sms_sent_at,
      created_at: followup.created_at,
      updated_at: followup.updated_at,
      // Birthday tracking fields
      is_birthday_followup: followup.is_birthday_followup,
      birthday_alert_sent: followup.birthday_alert_sent,
      birthday_alert_date: followup.birthday_alert_date,
      // Skip follow-up fields
      skip_followup: followup.skip_followup,
      skip_reason: followup.skip_reason,
      skip_date: followup.skip_date,
      skip_created_by: followup.skip_created_by,
      // Activity log
      activity_log: followup.activity_log || [],
    };

    return createSuccessResponse(
      followupDetails,
      200,
      "Follow-up details retrieved successfully"
    );
  } catch (error) {
    console.error("Error getting follow-up details:", error);
    return handleApiError(error);
  }
}

/**
 * PATCH - Update follow-up tag assignment
 * Used to add or remove tags from a follow-up
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Get current user session
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      throw new AuthenticationError("Unauthorized");
    }

    const currentUser = token.user as any;

    // Allow superadmin, admin, and employee to update follow-ups
    if (!["superadmin", "admin", "employee"].includes(currentUser.role)) {
      throw new AuthorizationError(
        "Only authorized staff can update follow-ups"
      );
    }

    await connectToDatabase();

    const { id } = await params;

    // Validate follow-up ID
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundError("Invalid follow-up ID");
    }

    // Parse request body
    const body = await request.json();
    const { tag_id } = body;

    // Find the follow-up
    const followup = await FollowUpModel.findById(id);

    if (!followup) {
      throw new NotFoundError("Follow-up not found");
    }

    // Update tag
    if (tag_id && Types.ObjectId.isValid(tag_id)) {
      followup.tag = new Types.ObjectId(tag_id);
    } else {
      followup.tag = undefined;
    }

    followup.updated_at = new Date();
    await followup.save();

    // Populate tag for response
    const updatedFollowup = await FollowUpModel.findById(id)
      .populate("tag", "name color")
      .select("_id tag")
      .lean();

    return createSuccessResponse(
      {
        followupId: updatedFollowup._id,
        tag: updatedFollowup.tag,
      },
      200,
      "Follow-up tag updated successfully"
    );
  } catch (error) {
    console.error("Error updating follow-up tag:", error);
    return handleApiError(error);
  }
}
