import { AdminModel, OrderModel } from "@/database/models";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  hasAnyPermission,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { NextRequest } from "next/server";
import z from "zod";

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    if (!(await hasAnyPermission([PERMISSIONS.ORDER.TRANSFER]))) {
      throw new AuthorizationError(
        permissionDeniedMessage([PERMISSIONS.ORDER.TRANSFER]),
      );
    }
    // Validate request body
    const reqBody = await validateRequestBody(
      request,
      z.object({
        employeeId: z.string().min(1, "Employee ID is required"),
        orders: z.array(z.string()).min(1, "At least one order is required"),
      })
    );
    const exist = await OrderModel.countDocuments({
      _id: { $in: reqBody.orders },
    });
    if (exist !== reqBody.orders.length) {
      throw new Error("One or more orders do not exist");
    }
    const employeeExist = await AdminModel.findById(reqBody.employeeId);
    if (!employeeExist) {
      throw new Error("Employee does not exist");
    }

    await OrderModel.updateMany(
      { _id: { $in: reqBody.orders } },
      {
        $set: {
          assigned_to: reqBody.employeeId,
          assign_by: session.user.id,
          assigned_at: new Date(),
        },
      }
    );

    // 🔹 ACTIVITY LOGGING - Log transfer activity for each order
    const orderCount = reqBody.orders.length;
    const transferDescription = `Transferred ${orderCount} order${
      orderCount > 1 ? "s" : ""
    } to ${employeeExist.name || employeeExist.email}`;

    // Log activity for each transferred order
    await Promise.all(
      reqBody.orders.map(async (orderId) => {
        try {
          await logUserActivity(request, {
            userId: session.user._id,
            role: session.user.role,
            actionType: "update",
            entityType: "Order",
            entityId: orderId,
            description: `Assigned order to ${
              employeeExist.name || employeeExist.email
            }`,
            metadata: {
              orderId,
              assignedTo: employeeExist.name || employeeExist.email,
              // assignedToId: reqBody.employeeId,
              assignedToEmail: employeeExist.email,
              assignedBy: session.user.name || session.user.email,
              // assignedById: session.user.id,
              assignedAt: new Date().toISOString(),
              actionType: "order_transfer",
              batchTransfer: orderCount > 1,
              totalOrdersInBatch: orderCount,
            },
          });
        } catch (logError) {
          console.error(
            `❌ Failed to log activity for order ${orderId}:`,
            logError
          );
        }
      })
    );

    console.log(
      `✅ ${transferDescription} by ${session.user.name || session.user.email}`
    );

    return createSuccessResponse({
      message: "Order transferred successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
