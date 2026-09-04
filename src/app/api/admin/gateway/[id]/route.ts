import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { UpdateGatewaySchema } from "@/features/admin/gateway/validation/paymentGatewayZodSchema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(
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
    const gateway = await PaymentGatewayModel.findById(id).lean();
    if (!gateway) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Gateway not found"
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();
    const { id } = await params;

    const body = await request.json();
    // Validate request using discriminated union
    const parsed = UpdateGatewaySchema.parse(body);
    // Find existing gateway
    const gateway = await PaymentGatewayModel.findById(id);
    if (!gateway) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Payment gateway not found"
      );
    }

    // Merge updates
    Object.assign(gateway, parsed);

    // Save with Mongoose pre-validate hooks enforcing:
    // 1. Charge option uniqueness
    // 2. Required fields for bkash/sslcommerz
    // 3. percentage_value / fixed_amount rules
    await gateway.save();

    return createSuccessResponse(
      gateway.toJSON(),
      StatusCodes.OK,
      "Payment gateway updated successfully"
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();
    const { id } = await params;
    const gateway = await PaymentGatewayModel.findByIdAndDelete(id);
    if (!gateway) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Gateway not found"
      );
    }
    return createSuccessResponse({ message: "Gateway deleted" });
  } catch (error) {
    return handleApiError(error);
  }
}
