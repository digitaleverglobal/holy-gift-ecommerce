import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { OrderTagSchema } from "@/features/admin/generalSettings/orderTag/validation/orderTagValidation";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty array if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();
    const orderTags = await OrderTagModel.find({ is_active: true }).lean();
    return createSuccessResponse(orderTags);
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
    let tags: string[] = [];
    if (typeof body.name === "string" && body.name.includes(",")) {
      tags = body.name
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);
    } else if (typeof body.name === "string") {
      tags = [body.name.trim()];
    }
    let created: any[] = [];
    let skipped: string[] = [];
    if (tags.length > 1) {
      for (const name of tags) {
        // Check if already exists
        const exists = await OrderTagModel.findOne({ name });
        if (exists) {
          skipped.push(name);
          continue;
        }
        const data = { ...body, name };
        const validated = await validateRequestBody(
          { json: async () => data } as any,
          OrderTagSchema
        );
        const orderTag = new OrderTagModel(validated);
        await orderTag.save();
        created.push(orderTag.toJSON());
      }
      let message = "Order tags created.";
      if (skipped.length > 0) {
        message += ` Skipped existing: ${skipped.join(", ")}`;
      }
      return createSuccessResponse(created, StatusCodes.CREATED, message);
    } else {
      // Single
      const exists = await OrderTagModel.findOne({ name: tags[0] });
      if (exists) {
        return createSuccessResponse(
          null,
          StatusCodes.CONFLICT,
          "Order tag already exists."
        );
      }
      const validated = await validateRequestBody(
        { json: async () => body } as any,
        OrderTagSchema
      );
      const orderTag = new OrderTagModel(validated);
      await orderTag.save();
      return createSuccessResponse(
        orderTag.toJSON(),
        StatusCodes.CREATED,
        "Order tag created."
      );
    }
  } catch (error) {
    return handleApiError(error);
  }
}
