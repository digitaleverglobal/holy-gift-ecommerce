import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function GET() {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();

    // Check if collection is empty
    const count = await PaymentGatewayModel.countDocuments();
    if (count === 0) {
      console.log("Count:", count);
      const defaults = [
        {
          title: "Cash on Delivery",
          description: "Pay with cash upon delivery",
          status: "inactive",
          type: "cod",
        },
        {
          title: "bKash",
          description: "Pay securely with bKash",
          status: "inactive",
          type: "bkash",
        },
        {
          title: "SSLCommerz",
          description: "Pay via SSLCommerz gateway",
          status: "inactive",
          type: "sslcommerz",
        },
      ];

      const result = await PaymentGatewayModel.insertMany(defaults);
      console.log("Result::: ", result);
    }

    // Return all gateways
    const response = await PaymentGatewayModel.find().sort({ type: 1 }).lean();
    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

// export async function POST(request: NextRequest) {
//   try {
//     const session = await getServerAuthSession();
//     if (!session || !session.user) {
//       throw new AuthorizationError("Unauthorized");
//     }
//     const gatewayData = await validateRequestBody(
//       request,
//       PaymentGatewaySchema
//     );
//     await connectToDatabase();
//     const gateway = new PaymentGatewayModel({ ...gatewayData });
//     await gateway.save();
//     return createSuccessResponse(
//       gateway.toJSON(),
//       StatusCodes.CREATED,
//       "Create gateway."
//     );
//   } catch (error) {
//     return handleApiError(error);
//   }
// }
