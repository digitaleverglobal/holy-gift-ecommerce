import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { UpdateOrderStatusSchema } from "@/features/admin/generalSettings/orderStatus/validation/orderStatusValidation";
import {
  updateOrderStatus,
  deleteOrderStatus,
} from "@/features/admin/generalSettings/orderStatus/lib/orderStatusService";

async function requireManagePermission(): Promise<void> {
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
}

// PUT /api/admin/order-statuses/[id] — update (slug is server-managed & immutable)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireManagePermission();
    await connectToDatabase();
    const { id } = await params;
    const input = await validateRequestBody(request, UpdateOrderStatusSchema);
    const updated = await updateOrderStatus(id, input);
    return createSuccessResponse(updated, 200, "Order status updated.");
  } catch (error) {
    return handleApiError(error);
  }
}

// DELETE /api/admin/order-statuses/[id] — hard delete, 409 when orders exist
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await requireManagePermission();
    await connectToDatabase();
    const { id } = await params;
    await deleteOrderStatus(id);
    return createSuccessResponse(null, 200, "Order status deleted.");
  } catch (error) {
    return handleApiError(error);
  }
}
