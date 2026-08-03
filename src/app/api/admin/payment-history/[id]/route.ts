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
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();
    const resolvedParams = await params;

    // 1. Find the payment before deleting (we need supplier_id + amount)
    const payment = await PaymentHistoryModel.findById(resolvedParams.id);
    if (!payment) throw new NotFoundError("Payment history not found");

    // 2. Delete the payment
    await PaymentHistoryModel.findByIdAndDelete(resolvedParams.id);

    // 3. Update supplier due (add back the deleted payment amount)
    await SupplierModel.findByIdAndUpdate(payment.supplier_id, {
      $inc: { previous_due: payment.amount }, // increment due by amount
    });

    return createSuccessResponse({
      message: "Payment history deleted successfully, supplier due updated",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
