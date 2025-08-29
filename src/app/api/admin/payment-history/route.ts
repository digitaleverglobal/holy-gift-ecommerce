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
    const supplierId = searchParams.get("supplier_id");
    const startDate = searchParams.get("start_date"); // ISO string
    const endDate = searchParams.get("end_date"); // ISO string
    const { page, limit, sort, order, search } = validateSearchParams(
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
    if (search) {
      // const isNumeric = /^\d+$/.test(search); // check if search is all digits
      // if (isNumeric) {
      //   filter.$or = [
      //     { invoice_no: parseInt(search, 10) }, // number match
      //     { purchase_note: { $regex: search, $options: "i" } },
      //   ];
      // } else {
      filter.$or = [{ payment_note: { $regex: search, $options: "i" } }];
      // }
    }

    if (supplierId) {
      filter.supplier_id = supplierId;
    }

    if (startDate || endDate) {
      filter.payment_date = {};
      if (startDate) {
        filter.payment_date.$gte = new Date(startDate);
      }
      if (endDate) {
        filter.payment_date.$lte = new Date(endDate);
      }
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
