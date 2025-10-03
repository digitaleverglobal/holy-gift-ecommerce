import { OrderModel } from "@/database/models";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { NextRequest } from "next/server";
import z from "zod";

export async function PUT(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    // Validate request body
    const reqBody = await validateRequestBody(
      request,
      z.object({
        id: z.string().min(1, "Order ID is required"),
        note: z.string().min(1, "Note is required"),
      })
    );

    const exist = await IncompleteOrderModel.countDocuments({
      _id: reqBody.id,
    });
    if (exist !== 1) {
      throw new Error("Order does not exist");
    }

    await IncompleteOrderModel.updateOne(
      { _id: reqBody.id },
      { $set: { notes: reqBody.note } }
    );
    await IncompleteOrderModel.findById(reqBody?.id);
    return createSuccessResponse({
      message: "Order note updated successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
