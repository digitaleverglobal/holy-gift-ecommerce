import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { getOrderStatusUsage } from "@/features/admin/generalSettings/orderStatus/lib/orderStatusService";

// GET /api/admin/order-statuses/usage?id=…|slug=… — live order count for a
// custom status (used by settings confirm dialogs + the delete guard UX).
// Guarded by SETTINGS.ORDER_STATUS.
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    const allowed = await hasPermission(PERMISSIONS.SETTINGS.ORDER_STATUS);
    if (!allowed) {
      throw new AuthorizationError(
        "You do not have permission to manage order statuses.",
      );
    }

    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const slug = searchParams.get("slug");
    if (!id && !slug) {
      throw new BadRequestError("Provide either id or slug query parameter.");
    }

    const usage = await getOrderStatusUsage({ id, slug });
    return createSuccessResponse(usage);
  } catch (error) {
    return handleApiError(error);
  }
}
