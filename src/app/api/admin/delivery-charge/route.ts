import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { StatusCodes } from "http-status-codes";
import { UpdateDeliveryChargeSchema } from "@/features/admin/deliveryPartners/validation/deliveryChargeValidation";
import { DeliveryChargeModel } from "@/features/admin/deliveryPartners/schema/deliveryChargeSchema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET() {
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
    // Fetch all delivery charges
    const deliveryCharges = await DeliveryChargeModel.find()
      .sort({ location: 1 })
      .lean();

    return createSuccessResponse(
      deliveryCharges,
      StatusCodes.OK,
      "Delivery charges fetched successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();
    const body = await request.json();

    // Validate request
    const parsed = UpdateDeliveryChargeSchema.parse(body);
    const { location } = parsed;

    if (!location) {
      throw new Error("Location is required");
    }

    // Upsert: update if exists, create if not
    const updated = await DeliveryChargeModel.findOneAndUpdate(
      { location },
      { $set: parsed },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return createSuccessResponse(
      updated.toJSON(),
      StatusCodes.OK,
      "Delivery charge configured successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
