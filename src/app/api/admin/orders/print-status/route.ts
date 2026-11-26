import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { StatusCodes } from "http-status-codes";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  hasAnyPermission,
  permissionDeniedMessage,
} from "@/lib/permissions/server";

// Validation schema for updating print status
const updatePrintStatusSchema = z.object({
  orderIds: z.array(z.string()).min(1, "At least one order ID is required"),
  is_printed: z.boolean(),
});

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized access" },
        { status: StatusCodes.UNAUTHORIZED }
      );
    }
    if (!(await hasAnyPermission([PERMISSIONS.ORDER.PRINT_SELECTED]))) {
      return NextResponse.json(
        { success: false, message: permissionDeniedMessage([PERMISSIONS.ORDER.PRINT_SELECTED]) },
        { status: 403 },
      );
    }

    await connectToDatabase();
    const body = await request.json();

    // Validate request body
    const validatedData = updatePrintStatusSchema.parse(body);
    const { orderIds, is_printed } = validatedData;

    // Update print status for multiple orders
    const updateResult = await OrderModel.updateMany(
      { _id: { $in: orderIds } },
      {
        $set: {
          is_printed,
          ...(is_printed && { printed_at: new Date() }),
          printed_by: session.user.id,
        },
      }
    );

    if (updateResult.matchedCount === 0) {
      return NextResponse.json(
        { success: false, message: "No orders found with the provided IDs" },
        { status: StatusCodes.NOT_FOUND }
      );
    }

    // Log activity for printing orders
    if (is_printed) {
      try {
        const now = new Date();
        await logUserActivity(request, {
          userId: session.user.id,
          role: session.user.role || "admin",
          actionType: "print",
          entityType: "order",
          entityId: orderIds.join(","),
          description: `Printed ${
            orderIds.length
          } order(s) at ${now.toLocaleString()}`,
          metadata: {
            orderCount: orderIds.length,
            printedAt: now.toISOString(),
            printDate: now.toLocaleDateString(),
            printTime: now.toLocaleTimeString(),
          },
        });
      } catch (logError) {
        console.error("Error logging print activity:", logError);
        // Don't fail the request if logging fails
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          updated_count: updateResult.modifiedCount,
          matched_count: updateResult.matchedCount,
        },
        message: `Successfully updated print status for ${updateResult.modifiedCount} orders`,
      },
      { status: StatusCodes.OK }
    );
  } catch (error) {
    console.error("Error updating print status:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, errors: error.issues, message: "Validation failed" },
        { status: StatusCodes.BAD_REQUEST }
      );
    }

    return NextResponse.json(
      { success: false, message: "Failed to update print status" },
      { status: StatusCodes.INTERNAL_SERVER_ERROR }
    );
  }
}
