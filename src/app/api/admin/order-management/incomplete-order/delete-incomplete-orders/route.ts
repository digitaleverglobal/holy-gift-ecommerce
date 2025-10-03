import { connectToDatabase } from "@/database/db";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { NextRequest } from "next/server";
import z from "zod";
import mongoose from "mongoose";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";

// ---------------- Validation Schema ----------------
const orderValidationSchema = z.object({
  orderIds: z.array(
    z.string().refine((id) => mongoose.Types.ObjectId.isValid(id), {
      message: "Invalid order id",
    })
  ),
});

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    const payload = await validateRequestBody(request, orderValidationSchema);

    // ---------------- Remove Orders ----------------
    const result = await IncompleteOrderModel.deleteMany({
      _id: { $in: payload.orderIds },
    });

    return createSuccessResponse({
      deletedCount: result.deletedCount,
      message: `${result.deletedCount} incomplete order(s) removed successfully`,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
