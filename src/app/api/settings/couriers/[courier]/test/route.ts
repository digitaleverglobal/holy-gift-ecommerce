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
import { findSharedCourierCredential } from "@/lib/couriers/credentialStore";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const VALID_COURIERS: CourierType[] = ["pathao", "steadfast", "redx", "paperfly"];

async function testCourierLogin(
  courier: CourierType
): Promise<{ success: boolean; message: string; expiresAt?: Date }> {
  try {
    switch (courier) {
      case "pathao": {
        // Also makes one rating request: the login alone can pass with a
        // token the rating endpoint rejects
        const service = new PathaoService();
        const result = await service.testConnection();
        return { success: true, ...result };
      }
      case "steadfast": {
        const service = new SteadfastService();
        const result = await service.login();
        return {
          success: true,
          message: "Successfully connected to Steadfast",
          expiresAt: result.expiresAt,
        };
      }
      case "redx": {
        const service = new RedxService();
        const result = await service.login();
        return {
          success: true,
          message: "Successfully connected to RedX",
          expiresAt: result.expiresAt,
        };
      }
      case "paperfly": {
        const service = new PaperflyService();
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
    if (!session?.user || session.user.role === "customer") {
      throw new AuthorizationError("Unauthorized");
    }
    if (!(await hasPermission(PERMISSIONS.SETTINGS.COURIER_FRAUD))) {
      throw new AuthorizationError(
        "You do not have permission to manage courier credentials",
      );
    }

    const { courier } = await params;

    if (!VALID_COURIERS.includes(courier as CourierType)) {
      throw new NotFoundError(`Invalid courier: ${courier}`);
    }

    await connectToDatabase();

    // Tests the shared credentials every fraud check uses
    const record = await findSharedCourierCredential(courier as CourierType);

    if (!record) {
      return createSuccessResponse(
        {
          success: false,
          message: "No credentials found. Please save your credentials first.",
        },
        StatusCodes.OK
      );
    }

    const result = await testCourierLogin(courier as CourierType);

    if (result.success) {
      await CourierCredentialModel.updateOne(
        { _id: record._id },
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
