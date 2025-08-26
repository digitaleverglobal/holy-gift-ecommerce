import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { PaymentHistoryModel } from "@/features/admin/paymentHistory/schema/paymentHistorySchema";
import { validateRequestBody } from "@/utils/validation";
import { updatePaymentHistorySchema } from "@/features/admin/paymentHistory/validation/paymentValidation";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) throw new AuthorizationError("Unauthorized");

    await connectToDatabase();

    const payment = await PaymentHistoryModel.findById(params.id)
      .populate("supplier_id")
      .lean();

    if (!payment) throw new NotFoundError("Payment history not found");

    return createSuccessResponse(payment);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) throw new AuthorizationError("Unauthorized");

    const updateData = await validateRequestBody(
      request,
      updatePaymentHistorySchema
    );

    await connectToDatabase();

    const payment = await PaymentHistoryModel.findByIdAndUpdate(
      params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    ).populate("supplier_id");

    if (!payment) throw new NotFoundError("Payment history not found");

    return createSuccessResponse(payment.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) throw new AuthorizationError("Unauthorized");

    await connectToDatabase();

    const payment = await PaymentHistoryModel.findByIdAndDelete(params.id);

    if (!payment) throw new NotFoundError("Payment history not found");

    return createSuccessResponse({
      message: "Payment history deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
