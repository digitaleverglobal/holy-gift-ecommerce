import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { CreateOrderStatusSchema } from "@/features/admin/generalSettings/orderStatus/validation/orderStatusValidation";
import {
  createOrderStatus,
  listOrderStatuses,
} from "@/features/admin/generalSettings/orderStatus/lib/orderStatusService";

// GET /api/admin/order-statuses — settings list (all customs + live usage)
// Guarded by SETTINGS.ORDER_STATUS (superadmin/masteradmin bypass).
export async function GET() {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    const allowed = await hasPermission(PERMISSIONS.SETTINGS.ORDER_STATUS);
    if (!allowed) {
      throw new AuthorizationError(
        "You do not have permission to manage order statuses."
      );
    }

    await connectToDatabase();
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const statuses = await listOrderStatuses();
    return createSuccessResponse(statuses);
  } catch (error) {
    return handleApiError(error);
  }
}

// POST /api/admin/order-statuses — create a custom status
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    const allowed = await hasPermission(PERMISSIONS.SETTINGS.ORDER_STATUS);
    if (!allowed) {
      throw new AuthorizationError(
        "You do not have permission to manage order statuses."
      );
    }

    await connectToDatabase();
    const input = await validateRequestBody(request, CreateOrderStatusSchema);
    const created = await createOrderStatus(input);
    return createSuccessResponse(
      created,
      StatusCodes.CREATED,
      "Order status created."
    );
  } catch (error) {
    return handleApiError(error);
  }
}
