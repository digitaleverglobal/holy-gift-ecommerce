import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateDeliveryPartnerSchema } from "@/features/admin/deliveryPartners/validation/deliveryPartners.validation";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return createSuccessResponse(
        { message: "Invalid delivery partner ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Find delivery partner by ID
    const deliveryPartner = await DeliveryPartnerModel.findById(
      params.id
    ).lean();

    if (!deliveryPartner) {
      return createSuccessResponse(
        { message: "Delivery partner not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(deliveryPartner);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return createSuccessResponse(
        { message: "Invalid delivery partner ID format" },
        StatusCodes.BAD_REQUEST
      );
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
      return createSuccessResponse(
        { message: "Delivery partner not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(deliveryPartner.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return createSuccessResponse(
        { message: "Invalid delivery partner ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Delete delivery partner
    const deliveryPartner = await DeliveryPartnerModel.findByIdAndDelete(
      params.id
    );

    if (!deliveryPartner) {
      return createSuccessResponse(
        { message: "Delivery partner not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse({
      message: "Delivery partner deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
