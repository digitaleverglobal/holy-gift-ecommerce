import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  missingPermissions,
  permissionDeniedMessage,
} from "@/lib/permissions/server";
import { AdminModel, OrderModel } from "@/database/models";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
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
    const missing = await missingPermissions([PERMISSIONS.INCOMPLETE_ORDER.ASSIGN_TO_EMPLOYEE]);
    if (missing.length > 0) {
      throw new AuthorizationError(permissionDeniedMessage(missing));
    }
    // Validate request body
    const reqBody = await validateRequestBody(
      request,
      z.object({
        employeeId: z.string().min(1, "Employee ID is required"),
        orders: z.array(z.string()).min(1, "At least one order is required"),
      })
    );
    const exist = await IncompleteOrderModel.countDocuments({
      _id: { $in: reqBody.orders },
    });
    if (exist !== reqBody.orders.length) {
      throw new Error("One or more orders do not exist");
    }
    const employeeExist = await AdminModel.findById(reqBody.employeeId);
    if (!employeeExist) {
      throw new Error("Employee does not exist");
    }
    await IncompleteOrderModel.updateMany(
      { _id: { $in: reqBody.orders } },
      { $set: { assign_to: reqBody.employeeId } }
    );

    return createSuccessResponse({
      message: "Order transferred successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
