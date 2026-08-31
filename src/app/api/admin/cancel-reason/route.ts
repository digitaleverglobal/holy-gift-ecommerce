import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { CancelReasonSchema } from "@/features/admin/generalSettings/cancelReason/validation/cancelReasonValidation";
import { CancelReasonModel } from "@/features/admin/generalSettings/cancelReason/schema/cancelReasonSchema";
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
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }
    await connectToDatabase();
    const cancelReasons = await CancelReasonModel.find({
      is_active: true,
    }).lean();
    return createSuccessResponse(cancelReasons);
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
    let reasons: string[] = [];
    if (typeof body.name === "string" && body.name.includes(",")) {
      reasons = body.name
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);
    } else if (typeof body.name === "string") {
      reasons = [body.name.trim()];
    }
    let created: any[] = [];
    let skipped: string[] = [];
    if (reasons.length > 1) {
      for (const name of reasons) {
        // Check if already exists
        const exists = await CancelReasonModel.findOne({ name });
        if (exists) {
          skipped.push(name);
          continue;
        }
        const data = { ...body, name };
        const validated = await validateRequestBody(
          { json: async () => data } as any,
          CancelReasonSchema
        );
        const cancelReason = new CancelReasonModel(validated);
        await cancelReason.save();
        created.push(cancelReason.toJSON());
      }
      let message = "Cancel reasons created.";
      if (skipped.length > 0) {
        message += ` Skipped existing: ${skipped.join(", ")}`;
      }
      return createSuccessResponse(created, StatusCodes.CREATED, message);
    } else {
      // Single
      const exists = await CancelReasonModel.findOne({ name: reasons[0] });
      if (exists) {
        return createSuccessResponse(
          null,
          StatusCodes.CONFLICT,
          "Cancel reason already exists."
        );
      }
      const validated = await validateRequestBody(
        { json: async () => body } as any,
        CancelReasonSchema
      );
      const cancelReason = new CancelReasonModel(validated);
      await cancelReason.save();
      return createSuccessResponse(
        cancelReason.toJSON(),
        StatusCodes.CREATED,
        "Cancel reason created."
      );
    }
  } catch (error) {
    return handleApiError(error);
  }
}
