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

    // Multiple sources creation
    if (sources.length > 1) {
      for (const name of sources) {
        const exists = await OrderSourceModel.findOne({ name });
        if (exists) {
          skipped.push(name);
          continue;
        }

        const data = { ...body, name };

        // ✅ Ensure only one default order source
        if (data.is_default) {
          const alreadyDefault = await OrderSourceModel.findOne({
            is_default: true,
          });
          if (alreadyDefault) {
            skipped.push(name + " (default already exists)");
            continue;
          }
        }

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
        message += ` Skipped: ${skipped.join(", ")}`;
      }

      return createSuccessResponse(created, StatusCodes.CREATED, message);
    } else {
      // Single source creation
      const exists = await OrderSourceModel.findOne({ name: sources[0] });
      if (exists) {
        return createSuccessResponse(
          null,
          StatusCodes.CONFLICT,
          "Order source already exists."
        );
      }

      // ✅ Check for multiple defaults
      if (body.is_default) {
        const alreadyDefault = await OrderSourceModel.findOne({
          is_default: true,
        });
        if (alreadyDefault) {
          return createSuccessResponse(
            null,
            StatusCodes.CONFLICT,
            "A default order source already exists. You cannot create another."
          );
        }
      }

      const validated = await validateRequestBody(
        { json: async () => body } as any,
        OrderSourceSchema
      );

      const orderSource = new OrderSourceModel(validated);
      await orderSource.save();

      return createSuccessResponse(
        orderSource.toJSON(),
        StatusCodes.CREATED,
        "Order source created."
      );
    }
  } catch (error) {
    return handleApiError(error);
  }
}
