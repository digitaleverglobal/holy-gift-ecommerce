import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { PaymentGatewaySchema } from "@/features/admin/gateway/validation/paymentGatewayZodSchema";
import { paginationSchema } from "@/features/admin/support/support/validation/support.validation";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    await connectToDatabase();
    const response = await PaymentGatewayModel.find().lean();
    // const searchParams = new URL(request.url).searchParams;
    // const { page, limit, sort, order } = validateSearchParams(
    //   searchParams,
    //   paginationSchema
    // );
    // const filter: any = {};
    // // Optionally add filters here (e.g., status/type)
    // if (searchParams.get("status")) filter.status = searchParams.get("status");
    // if (searchParams.get("type")) filter.type = searchParams.get("type");
    // const skip = (page - 1) * limit;
    // const sortObj: Record<string, 1 | -1> = sort
    //   ? { [sort]: order === "asc" ? 1 : -1 }
    //   : { createdAt: -1 };
    // const [gateways, total] = await Promise.all([
    //   PaymentGatewayModel.find(filter)
    //     .sort(sortObj)
    //     .skip(skip)
    //     .limit(limit)
    //     .lean(),
    //   PaymentGatewayModel.countDocuments(filter),
    // ]);
    // const response = {
    //   gateways,
    //   pagination: {
    //     page,
    //     limit,
    //     total,
    //     totalPages: Math.ceil(total / limit),
    //   },
    //   filters: {
    //     status: searchParams.get("status") || null,
    //     type: searchParams.get("type") || null,
    //   },
    // };
    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    const gatewayData = await validateRequestBody(
      request,
      PaymentGatewaySchema
    );
    await connectToDatabase();
    const gateway = new PaymentGatewayModel({ ...gatewayData });
    await gateway.save();
    return createSuccessResponse(
      gateway.toJSON(),
      "Create gateway.",
      StatusCodes.CREATED
    );
  } catch (error) {
    return handleApiError(error);
  }
}
