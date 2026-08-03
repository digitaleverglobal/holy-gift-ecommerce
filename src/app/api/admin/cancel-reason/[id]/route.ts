import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { CancelReasonModel } from "@/features/admin/generalSettings/cancelReason/schema/cancelReasonSchema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }
    await connectToDatabase();
    const { id } = await params;
    const updated = await CancelReasonModel.findByIdAndUpdate(
      id,
      { is_active: false },
      { new: true }
    );
    if (!updated) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Cancel reason not found."
      );
    }
    return createSuccessResponse(
      updated,
      StatusCodes.OK,
      "Cancel reason inactivated."
    );
  } catch (error) {
    return handleApiError(error);
  }
}
