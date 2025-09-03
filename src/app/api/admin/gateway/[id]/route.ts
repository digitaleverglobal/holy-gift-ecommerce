import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import {
  PaymentGatewaySchema,
  UpdateGatewaySchema,
} from "@/features/admin/gateway/validation/paymentGatewayZodSchema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function GET(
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
    const gateway = await PaymentGatewayModel.findById(id).lean();
    if (!gateway) {
      return createSuccessResponse(
        null,
        "Gateway not found",
        StatusCodes.NOT_FOUND
      );
    }
    return createSuccessResponse(gateway);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    const updateData = await validateRequestBody(request, UpdateGatewaySchema);
    await connectToDatabase();
    const { id } = await params;
    const gateway = await PaymentGatewayModel.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );
    if (!gateway) {
      return createSuccessResponse(
        null,
        "Gateway not found",
        StatusCodes.NOT_FOUND
      );
    }
    return createSuccessResponse(
      gateway,
      "Updated Successfull",
      StatusCodes.OK
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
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
    const gateway = await PaymentGatewayModel.findByIdAndDelete(id);
    if (!gateway) {
      return createSuccessResponse(
        null,
        "Gateway not found",
        StatusCodes.NOT_FOUND
      );
    }
    return createSuccessResponse({ message: "Gateway deleted" });
  } catch (error) {
    return handleApiError(error);
  }
}
