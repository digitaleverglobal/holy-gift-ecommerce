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
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) throw new AuthorizationError("Unauthorized");

    await connectToDatabase();
    const resolvedParams = await params;

    const payment = await PaymentHistoryModel.findById(resolvedParams.id)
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
    const resolvedParams = await params;

    const payment = await PaymentHistoryModel.findByIdAndUpdate(
      resolvedParams.id,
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
    const resolvedParams = await params;

    const payment = await PaymentHistoryModel.findByIdAndDelete(
      resolvedParams.id
    );

    if (!payment) throw new NotFoundError("Payment history not found");

    return createSuccessResponse({
      message: "Payment history deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
