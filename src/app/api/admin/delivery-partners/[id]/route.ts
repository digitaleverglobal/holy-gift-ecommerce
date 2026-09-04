import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateDeliveryPartnerSchema } from "@/features/admin/deliveryPartners/validation/deliveryPartners.validation";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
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

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid delivery partner ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find delivery partner by ID
    const deliveryPartner = await DeliveryPartnerModel.findById(
      params.id
    ).lean();

    if (!deliveryPartner) {
      throw new BadRequestError("Delivery partner not found");
    }

    return createSuccessResponse(deliveryPartner);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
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

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid delivery partner ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateDeliveryPartnerSchema
    );

    // Connect to database
    await connectToDatabase();

    // Update delivery partner
    const deliveryPartner = await DeliveryPartnerModel.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!deliveryPartner) {
      throw new BadRequestError("Delivery partner not found");
    }

    return createSuccessResponse(deliveryPartner.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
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

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid delivery partner ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete delivery partner
    const deliveryPartner = await DeliveryPartnerModel.findByIdAndDelete(
      params.id
    );

    if (!deliveryPartner) {
      throw new BadRequestError("Delivery partner not found");
    }

    return createSuccessResponse({
      message: "Delivery partner deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
