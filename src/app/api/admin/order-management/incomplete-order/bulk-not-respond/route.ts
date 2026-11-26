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

const bulkNotRespondSchema = z.object({
  ids: z
    .array(z.string().min(1, "Incomplete order ID is required"))
    .min(1, "At least one order ID is required"),
});

export async function PATCH(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    const missing = await missingPermissions([PERMISSIONS.INCOMPLETE_ORDER.NOT_RESPOND]);
    if (missing.length > 0) {
      throw new AuthorizationError(permissionDeniedMessage(missing));
    }

    await connectToDatabase();

    const { ids } = await validateRequestBody(
      request,
      bulkNotRespondSchema
    );

    const successfulOrders: any[] = [];
    const failedOrders: any[] = [];

    // Process each order
    for (const orderId of ids) {
      try {
        // Validate incomplete order exists
        const incompleteOrder = await IncompleteOrderModel.findById(orderId);
        if (!incompleteOrder) {
          throw new BadRequestError("Incomplete order not found");
        }

        // Update status to not_respond
        incompleteOrder.status = "not_respond" as any;
        await incompleteOrder.save();

        successfulOrders.push({
          orderId,
          status: "not_respond",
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
        message: `${successfulOrders.length} order(s) marked as not responding successfully${
          failedOrders.length > 0 ? `, ${failedOrders.length} failed` : ""
        }`,
        successfulOrders,
        failedOrders,
        totalProcessed: ids.length,
        successCount: successfulOrders.length,
        failedCount: failedOrders.length,
      },
      StatusCodes.OK
    );
  } catch (error) {
    return handleApiError(error);
  }
}
