"use server";

import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import OrderNoteModel from "../../orders/schema/noteSchema";
import { headers } from "next/headers";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";

export const deleteOrderNote = async (orderId: string, noteId: string) => {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }
    const missing = await missingPermissions([PERMISSIONS.ORDER.DELETE_NOTE]);
    if (missing.length > 0) {
      return { success: false, error: permissionDeniedMessage(missing) };
    }
    await connectToDatabase();
    const order = await OrderModel.findById(orderId);
    if (!order) {
      return { success: false, error: "Order not found" };
    }
    const note = await OrderNoteModel.deleteOne({
      _id: noteId,
      order_id: orderId,
    });
    if (!note) {
      return { success: false, error: "Note not found" };
    }
    const headerList = await headers();
    const req = { headers: headerList };
    await logUserActivity(req, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "delete",
      entityType: "Order",
      entityId: orderId, // Using order ID as the main entity reference
      description: `Deleted a note from order`,
      metadata: {
        orderId,
        noteId,
      },
    });
    return { success: true, message: "Note deleted successfully" };
  } catch (error) {
    console.error("Error deleting note:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
};
