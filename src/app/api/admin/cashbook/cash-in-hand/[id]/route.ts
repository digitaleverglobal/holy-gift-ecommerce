import { NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { CashInHandModel } from "@/features/admin/cashbook/cash-in-hand/schema/cash-in-hand.schema";
import { updateCashInHandSchema } from "@/features/admin/cashbook/cash-in-hand/validation/cash-in-hand.validation";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { validateRequestBody } from "@/utils/validation";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateCashInHandSchema
    );

    // Connect to database
    await connectToDatabase();

    // Update cash in hand
    const cashInHand = await CashInHandModel.findByIdAndUpdate(
      params.id,
      {
        ...updateData,
        ...(updateData.cash_date && {
          cash_date: new Date(updateData.cash_date),
        }),
      },
      { new: true, runValidators: true }
    );

    if (!cashInHand) {
      throw new NotFoundError("Cash in hand record not found");
    }

    return createSuccessResponse(cashInHand.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database
    await connectToDatabase();

    // Delete cash in hand
    const cashInHand = await CashInHandModel.findByIdAndDelete(params.id);

    if (!cashInHand) {
      throw new NotFoundError("Cash in hand record not found");
    }

    return createSuccessResponse(
      { message: "Cash in hand record deleted successfully" },
      StatusCodes.OK
    );
  } catch (error) {
    return handleApiError(error);
  }
}
