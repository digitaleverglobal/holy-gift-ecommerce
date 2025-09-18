import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";

export async function GET() {
  try {
    await connectToDatabase();

    // Only expose safe/public fields
    const gateways = await PaymentGatewayModel.find({ status: "active" })
      .sort({ type: 1 })
      .select("title description type charge_option percentage_value fixed_amount")
      .lean();

    return createSuccessResponse(gateways);
  } catch (error) {
    return handleApiError(error);
  }
}
