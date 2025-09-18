import { connectToDatabase } from "@/database/db";
import { DeliveryChargeModel } from "@/features/admin/deliveryPartners/schema/deliveryChargeSchema";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { StatusCodes } from "http-status-codes";

export async function GET() {
  try {
    await connectToDatabase();
    const charges = await DeliveryChargeModel.find({ status: "active" })
      .sort({ location: 1 })
      .lean();
    return createSuccessResponse(
      charges,
      StatusCodes.OK,
      "Delivery charges fetched successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
