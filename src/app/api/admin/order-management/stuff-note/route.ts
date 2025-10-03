import { OrderModel } from "@/database/models";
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

    const exist = await OrderModel.countDocuments({ _id: reqBody.id });
    if (exist !== 1) {
      throw new Error("Order does not exist");
    }

    await OrderModel.updateOne(
      { _id: reqBody.id },
      { $set: { staff_note: reqBody.note } }
    );
    await OrderModel.findById(reqBody?.id);
    return createSuccessResponse({
      message: "Incomplete order note updated successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
