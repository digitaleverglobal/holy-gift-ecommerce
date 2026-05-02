import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { CourierCredentialModel } from "@/features/admin/courier-credentials/schema/courierCredential.schema";
import { StatusCodes } from "http-status-codes";
import { revalidatePath } from "next/cache";
import { CourierType } from "@/features/admin/courier-credentials/types/courier-credential.types";
import { PathaoService } from "@/lib/couriers/pathao";
import { SteadfastService } from "@/lib/couriers/steadfast";
import { RedxService } from "@/lib/couriers/redx";
import { PaperflyService } from "@/lib/couriers/paperfly";

const VALID_COURIERS: CourierType[] = ["pathao", "steadfast", "redx", "paperfly"];

async function testCourierLogin(
  userId: string,
  courier: CourierType
): Promise<{ success: boolean; message: string; expiresAt?: Date }> {
  try {
    switch (courier) {
      case "pathao": {
        const service = new PathaoService(userId);
        const result = await service.login();
        return {
          success: true,
          message: "Successfully connected to Pathao",
          expiresAt: result.expiresAt,
        };
      }
      case "steadfast": {
        const service = new SteadfastService(userId);
        const result = await service.login();
        return {
          success: true,
          message: "Successfully connected to Steadfast",
          expiresAt: result.expiresAt,
        };
      }
      case "redx": {
        const service = new RedxService(userId);
        const result = await service.login();
        return {
          success: true,
          message: "Successfully connected to RedX",
          expiresAt: result.expiresAt,
        };
      }
      case "paperfly": {
        const service = new PaperflyService(userId);
        const result = await service.login();
        return {
          success: true,
          message: "Successfully connected to Paperfly",
          expiresAt: result.expiresAt,
        };
      }
      default:
        return {
          success: false,
          message: "Unknown courier",
        };
    }
  } catch (error: any) {
    return {
      success: false,
      message: error?.message || "Connection failed",
    };
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courier: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const { courier } = await params;

    if (!VALID_COURIERS.includes(courier as CourierType)) {
      throw new NotFoundError(`Invalid courier: ${courier}`);
    }

    await connectToDatabase();

    const record = await CourierCredentialModel.findOne({
      userId: session.user._id,
      courier: courier as CourierType,
      isActive: true,
    }).lean();

    if (!record) {
      return createSuccessResponse(
        {
          success: false,
          message: "No credentials found. Please save your credentials first.",
        },
        StatusCodes.OK
      );
    }

    const result = await testCourierLogin(session.user._id, courier as CourierType);

    if (result.success && result.expiresAt) {
      await CourierCredentialModel.updateOne(
        {
          userId: session.user._id,
          courier: courier as CourierType,
        },
        {
          $set: {
            "authData.lastAuthenticatedAt": new Date(),
          },
        }
      );
    }

    revalidatePath("/admin/settings/couriers");

    return createSuccessResponse({
      success: result.success,
      message: result.message,
      expiresAt: result.expiresAt,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
