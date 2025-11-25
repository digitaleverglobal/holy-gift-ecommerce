import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getToken } from "next-auth/jwt";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { env } from "@/config";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import mongoose from "mongoose";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";

// POST - Approve COD change for an order
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();

    // Get current user session using getToken for API routes
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const currentUser = token.user as any;

    // Check user permission
    const permissionCheck = await checkUserPermission(
      currentUser._id,
      PERMISSIONS.ORDER.ALL
    );

    if (!permissionCheck.isSuperAdmin && !permissionCheck.hasPermission) {
      throw new AuthorizationError(
        "You don't have permission to approve COD changes"
      );
    }

    const { id } = await params;

    // Find the order
    const order = await OrderModel.findById(id);

    if (!order) {
      throw new AuthorizationError("Order not found");
    }

    // Verify this is a COD change order
    if (!order.cod_change) {
      throw new AuthorizationError("This order is not marked for COD change");
    }

    // Check if already approved
    if (order.cod_change_approved) {
      return createSuccessResponse({
        message: "COD change was already approved",
        approved_at: order.cod_change_approved_at,
        approved_by: order.cod_change_approved_by,
      });
    }

    // Update the order with approval information
    order.cod_change_approved = true;
    order.cod_change_approved_at = new Date();
    order.cod_change_approved_by = new mongoose.Types.ObjectId(currentUser._id);

    await order.save();

    // Log the activity with comprehensive metadata
    await logUserActivity(request, {
      userId: currentUser._id,
      role: currentUser.role,
      actionType: "update",
      entityType: "Order",
      entityId: order._id.toString(),
      description: `COD change approved for order ${order.invoice_id} by ${currentUser.name} (${currentUser.email})`,
      metadata: {
        cod_change_approved: true,
        cod_change_approved_at: order.cod_change_approved_at,
        cod_change_approved_by: {
          id: currentUser._id,
          name: currentUser.name,
          email: currentUser.email,
        },
        order_invoice_id: order.invoice_id,
        order_status: order.order_status,
        customer: {
          name: (order.customer as any)?.name,
          phone: (order.customer as any)?.phone,
        },
        cod_change_details: {
          cod_changed_at: order.cod_changed_at,
          current_payment_method: order.payment_method,
        },
        approval_timestamp: order.cod_change_approved_at,
        approved_by_user: {
          id: currentUser._id,
          name: currentUser.name,
          email: currentUser.email,
          role: currentUser.role,
        },
      },
    });

    console.log(
      `✅ COD change approved for order ${order.invoice_id} by ${currentUser.name} (${currentUser._id})`
    );

    return createSuccessResponse({
      message: "COD change approved successfully",
      order_id: order._id,
      invoice_id: order.invoice_id,
      approved_at: order.cod_change_approved_at,
      approved_by: {
        id: currentUser._id,
        name: currentUser.name,
        email: currentUser.email,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
