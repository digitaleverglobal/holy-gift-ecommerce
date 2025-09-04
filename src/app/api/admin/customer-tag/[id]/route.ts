import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { CustomerTagModel } from "@/features/admin/generalSettings/customerTag/schema/customerTagModel";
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
    const updated = await CustomerTagModel.findByIdAndUpdate(
      id,
      { is_active: false },
      { new: true }
    );
    if (!updated) {
      return createSuccessResponse(
        null,
        "Customer tag not found.",
        StatusCodes.NOT_FOUND
      );
    }
    return createSuccessResponse(
      updated,
      "Customer tag inactivated.",
      StatusCodes.OK
    );
  } catch (error) {
    return handleApiError(error);
  }
}
