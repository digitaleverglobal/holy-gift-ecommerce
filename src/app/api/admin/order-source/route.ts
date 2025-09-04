import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { OrderSourceSchema } from "@/features/admin/generalSettings/orderSource/validation/orderSourceValidation";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    await connectToDatabase();
    const orderSources = await OrderSourceModel.find({
      is_active: true,
    }).lean();
    return createSuccessResponse(orderSources);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    await connectToDatabase();
    const body = await request.json();
    let sources: string[] = [];
    if (typeof body.name === "string" && body.name.includes(",")) {
      sources = body.name
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);
    } else if (typeof body.name === "string") {
      sources = [body.name.trim()];
    }
    let created: any[] = [];
    let skipped: string[] = [];
    if (sources.length > 1) {
      for (const name of sources) {
        // Check if already exists
        const exists = await OrderSourceModel.findOne({ name });
        if (exists) {
          skipped.push(name);
          continue;
        }
        const data = { ...body, name };
        const validated = await validateRequestBody(
          { json: async () => data } as any,
          OrderSourceSchema
        );
        const orderSource = new OrderSourceModel(validated);
        await orderSource.save();
        created.push(orderSource.toJSON());
      }
      let message = "Order sources created.";
      if (skipped.length > 0) {
        message += ` Skipped existing: ${skipped.join(", ")}`;
      }
      return createSuccessResponse(created, message, StatusCodes.CREATED);
    } else {
      // Single
      const exists = await OrderSourceModel.findOne({ name: sources[0] });
      if (exists) {
        return createSuccessResponse(
          null,
          "Order source already exists.",
          StatusCodes.CONFLICT
        );
      }
      const validated = await validateRequestBody(
        { json: async () => body } as any,
        OrderSourceSchema
      );
      const orderSource = new OrderSourceModel(validated);
      await orderSource.save();
      return createSuccessResponse(
        orderSource.toJSON(),
        "Order source created.",
        StatusCodes.CREATED
      );
    }
  } catch (error) {
    return handleApiError(error);
  }
}
