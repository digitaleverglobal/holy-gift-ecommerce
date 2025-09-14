import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    const { id } = await params;

    // Step 1: Find the order source first
    const orderSource = await OrderSourceModel.findById(id);
    if (!orderSource) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Order source not found."
      );
    }

    // Step 2: Prevent inactivating default source
    if (orderSource.is_default) {
      return createSuccessResponse(
        null,
        StatusCodes.BAD_REQUEST,
        "You cannot inactivate the default order source."
      );
    }

    // Step 3: Update if not default
    orderSource.is_active = false;
    await orderSource.save();

    return createSuccessResponse(
      orderSource,
      StatusCodes.OK,
      "Order source inactivated."
    );
  } catch (error) {
    return handleApiError(error);
  }
}
