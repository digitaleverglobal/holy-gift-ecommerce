import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
import { NextRequest } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { connectToDatabase } from "@/database/db";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import { StatusCodes } from "http-status-codes";
import z from "zod";
import { incompleteOrderStatusEnums } from "@/features/admin/order-management/incomplete-order/utils/constants";

const bulkCancelSchema = z.object({
  orderIds: z
    .array(z.string().min(1, "Incomplete order ID is required"))
    .min(1, "At least one order ID is required"),
  status: z.enum(incompleteOrderStatusEnums as [string, ...string[]]),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    const missing = await missingPermissions([PERMISSIONS.INCOMPLETE_ORDER.DELETE_ORDER]);
    if (missing.length > 0) {
      throw new AuthorizationError(permissionDeniedMessage(missing));
    }

    await connectToDatabase();

    const { orderIds, status } = await validateRequestBody(
      request,
      bulkCancelSchema
    );

    const successfulOrders: any[] = [];
    const failedOrders: any[] = [];

    // Process each order using same logic as single cancel
    for (const orderId of orderIds) {
      try {
        // EXACT SAME LOGIC AS SINGLE CANCEL API STARTS HERE

        // Validate incomplete order exists
        const incompleteOrder = await IncompleteOrderModel.findById(orderId);
        if (!incompleteOrder) {
          throw new BadRequestError("Incomplete order not found");
        }

        // No type assertion needed now - types are aligned
        incompleteOrder.status = status as any;
        await incompleteOrder.save();

        successfulOrders.push({
          orderId,
          status,
        });
      } catch (error: any) {
        failedOrders.push({
          orderId,
          error: error.message || "Unknown error",
        });
      }
    }

    return createSuccessResponse(
      {
        message: `${successfulOrders.length} order(s) cancelled successfully${
          failedOrders.length > 0 ? `, ${failedOrders.length} failed` : ""
        }`,
        successfulOrders,
        failedOrders,
        totalProcessed: orderIds.length,
        successCount: successfulOrders.length,
        failedCount: failedOrders.length,
      },
      StatusCodes.OK
    );
  } catch (error) {
    return handleApiError(error);
  }
}
