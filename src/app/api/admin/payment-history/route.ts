import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { StatusCodes } from "http-status-codes";
import { paginationSchema } from "@/features/auth/validation/user.validation";
import { PaymentHistoryModel } from "@/features/admin/paymentHistory/schema/paymentHistorySchema";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import { createPaymentHistorySchema } from "@/features/admin/paymentHistory/validation/paymentValidation";

export async function GET(request: NextRequest) {
  try {
    // ✅ Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // ✅ Connect DB
    await connectToDatabase();

    // ✅ Parse query params
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    const skip = (page - 1) * limit;

    // ✅ Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // ✅ Optional search filter (by note or amount)
    const filter: Record<string, any> = {};
    const search = searchParams.get("search");
    if (search) {
      filter.$or = [
        { payment_note: { $regex: search, $options: "i" } },
        { amount: Number.isNaN(Number(search)) ? undefined : Number(search) },
      ].filter(Boolean); // remove invalid conditions
    }

    // ✅ Fetch payments
    const payments = await PaymentHistoryModel.find(filter)
      .populate({ path: "supplier_id", model: SupplierModel, select: "-__v" })
      .select("-__v")
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean();

    // ✅ Count total
    const total = await PaymentHistoryModel.countDocuments(filter);

    // ✅ Response
    const response = {
      payments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // ✅ Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // ✅ Validate body
    const paymentData = await validateRequestBody(
      request,
      createPaymentHistorySchema
    );

    // ✅ Connect DB
    await connectToDatabase();

    // ✅ Create payment record
    const payment = await PaymentHistoryModel.create(paymentData);

    return createSuccessResponse(payment.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
