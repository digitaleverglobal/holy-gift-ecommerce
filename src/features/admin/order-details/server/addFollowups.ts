"use server";

import { connectToDatabase } from "@/database/db";
import { OrderItemModel, OrderModel } from "@/database/models";
import { FollowUpModel } from "@/features/admin/followups/schema/followUpSchema";
import OrderNoteModel from "@/features/admin/orders/schema/noteSchema";
import { headers } from "next/headers";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";

interface AddFollowupsParams {
  orderId: string;
  productId: string;
  productName: string;
  scheduleDate: string;
  note: string;
  addToStaffNote: boolean;
}

interface AddFollowupsResponse {
  success: boolean;
  message?: string;
  error?: string;
  data?: {
    followUpId: string;
    staffNoteId?: string;
  };
}

export async function addFollowups(
  data: AddFollowupsParams
): Promise<AddFollowupsResponse> {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }
    const missing = await missingPermissions([PERMISSIONS.ORDER.PRODUCT_FOLLOWUP]);
    if (missing.length > 0) {
      return { success: false, error: permissionDeniedMessage(missing) };
    }

    const {
      orderId,
      productId,
      productName,
      scheduleDate,
      note,
      addToStaffNote,
    } = data;

    // 🔹 VALIDATE INPUT
    if (!orderId || !productId) {
      return {
        success: false,
        error: "Order ID and Product ID are required",
      };
    }

    if (!scheduleDate) {
      return {
        success: false,
        error: "Schedule date is required",
      };
    }

    if (!note || note.trim().length === 0) {
      return { success: false, error: "Follow-up note is required" };
    }

    if (note.length > 1000) {
      return {
        success: false,
        error: "Follow-up note cannot exceed 1000 characters",
      };
    }

    // Validate schedule date is in the future
    const scheduleDateObj = new Date(scheduleDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (scheduleDateObj < today) {
      return {
        success: false,
        error: "Schedule date must be in the future",
      };
    }

    await connectToDatabase();

    // 🔹 VERIFY ORDER EXISTS
    const order = await OrderModel.findById(orderId).populate("customer");
    if (!order) {
      return { success: false, error: "Order not found" };
    }

    // 🔹 VERIFY ORDER ITEM EXISTS
    const orderItem = await OrderItemModel.findOne({
      _id: productId,
      order_id: orderId,
    }).populate("product_variant_id");

    if (!orderItem) {
      return { success: false, error: "Order item not found" };
    }

    // 🔹 GET CUSTOMER INFO
    const customer = order.customer as any;
    const customerPhone = customer?.phone || "";

    if (!customerPhone) {
      return { success: false, error: "Customer phone number not found" };
    }

    // 🔹 CREATE FOLLOW-UP RECORD
    const followUp = await FollowUpModel.create({
      customer_id: customer?._id || order.customer,
      phone: customerPhone,
      schedule_date: scheduleDateObj,
      notes: [
        {
          text: note,
          added_by: session.user._id,
          added_at: new Date(),
        },
      ],
      status: "listed",
      order_items: [productId],
      sms_status: "pending",
      // assigned_to: session.user._id,
      // assigned_at: new Date(),
    });

    if (!followUp) {
      return { success: false, error: "Failed to create follow-up" };
    }

    let staffNoteId: string | undefined;

    // 🔹 ADD TO STAFF NOTE IF CHECKBOX IS ENABLED
    if (addToStaffNote) {
      try {
        const staffNoteContent = `📅 Follow-up scheduled for ${scheduleDateObj.toLocaleDateString()} for product "${productName}"\n\n${note}`;

        const staffNote = await OrderNoteModel.findOneAndUpdate(
          {
            order_id: orderId,
            note_type: "staff_note",
          },
          {
            order_id: orderId,
            content: staffNoteContent,
            created_by: session.user._id,
            note_type: "staff_note",
            updated_at: new Date(),
          },
          { upsert: true, new: true }
        );

        staffNoteId = staffNote?._id.toString();
      } catch (staffNoteError) {
        console.error("❌ Error adding to staff note:", staffNoteError);
        // Don't fail the entire operation if staff note fails
      }
    }

    // 🔹 ACTIVITY LOGGING
    const headerList = await headers();
    const req = { headers: headerList };

    const productVariant = orderItem.product_variant_id as any;
    const variantSKU = productVariant?.SKU || "N/A";

    await logUserActivity(req, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "create",
      entityType: "FollowUp",
      entityId: orderId.toString(),
      description: `Scheduled follow-up for ${productName} (${variantSKU}) on ${scheduleDateObj.toLocaleDateString()}`,
      metadata: {
        orderId,
        orderItemId: productId,
        followUpId: followUp._id.toString(),
        productName,
        variantSKU,
        customerName: customer?.name || "N/A",
        customerPhone,
        scheduleDate: scheduleDateObj.toISOString(),
        note,
        addedToStaffNote: addToStaffNote,
        staffNoteId,
        createdBy: session.user.name || session.user.email,
        createdAt: new Date().toISOString(),
        actionType: "follow_up_scheduled",
        status: "listed",
      },
    });

    console.log(
      `✅ Follow-up scheduled: ${productName} (${variantSKU}) for ${scheduleDateObj.toLocaleDateString()} by ${
        session.user.name || session.user.email
      }`
    );

    return {
      success: true,
      message: `Follow-up scheduled successfully for ${scheduleDateObj.toLocaleDateString()}`,
      data: {
        followUpId: followUp._id.toString(),
        staffNoteId,
      },
    };
  } catch (error) {
    console.error("❌ Error scheduling follow-up:", error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to schedule follow-up",
    };
  }
}
