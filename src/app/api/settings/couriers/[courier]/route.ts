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
import { z } from "zod";
import {
  CourierType,
  CourierCredentials,
  PathaoCredentials,
  SteadfastCredentials,
  RedxCredentials,
  PaperflyCredentials,
} from "@/features/admin/courier-credentials/types/courier-credential.types";
import { CourierCredentialValidation } from "@/features/admin/courier-credentials/validation/courier-credential.validation";
import {
  maskSteadfastCredentials,
  mergeSteadfastCredentials,
} from "@/features/admin/courier-credentials/lib/steadfastCredentials";
import {
  maskPathaoCredentials,
  mergePathaoCredentials,
} from "@/features/admin/courier-credentials/lib/pathaoCredentials";
import { hasSteadfastApiKeys } from "@/lib/couriers/steadfastScore";
import { findSharedCourierCredential } from "@/lib/couriers/credentialStore";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

const VALID_COURIERS: CourierType[] = [
  "pathao",
  "steadfast",
  "redx",
  "paperfly",
];

const getCredentialSchema = (courier: CourierType) => {
  const schemas: Record<CourierType, z.ZodObject<any, any>> = {
    pathao: z.object({
      username: z.string().min(1, "Username is required"),
      password: z.string().min(1, "Password is required").optional(),
    }),
    steadfast: CourierCredentialValidation.steadfastCredentialSchema,
    redx: z.object({
      phone: z.string().min(11, "Phone must be at least 11 digits"),
      password: z.string().min(1, "Password is required").optional(),
    }),
    paperfly: z.object({
      username: z.string().min(1, "Username is required"),
      password: z.string().min(1, "Password is required").optional(),
    }),
  };

  return schemas[courier];
};

/**
 * Courier credentials are company-wide (lib/couriers/credentialStore.ts), so
 * changing them changes the courier ratings every account sees. Only staff
 * with the Courier Credentials permission may read or change them.
 */
async function requireCourierSettingsAccess() {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    throw new AuthorizationError("Unauthorized");
  }
  if (!(await hasPermission(PERMISSIONS.SETTINGS.COURIER_FRAUD))) {
    throw new AuthorizationError(
      "You do not have permission to manage courier credentials",
    );
  }
  return session;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courier: string }> },
) {
  try {
    await requireCourierSettingsAccess();

    const { courier } = await params;

    if (!VALID_COURIERS.includes(courier as CourierType)) {
      throw new NotFoundError(`Invalid courier: ${courier}`);
    }

    // The shared record every fraud check uses
    const record = await findSharedCourierCredential(courier as CourierType);

    // API keys have no session: connected once a connection test passed
    const usesApiKeys =
      courier === "steadfast" &&
      hasSteadfastApiKeys(record?.credentials as SteadfastCredentials);
    const isConnected = usesApiKeys
      ? !!record?.authData?.lastAuthenticatedAt
      : !!record &&
        record.authData?.expiresAt &&
        new Date(record.authData.expiresAt) > new Date() &&
        (record.authData?.accessToken ||
          record.authData?.csrfToken ||
          record.authData?.cookies);

    let maskedCredentials = null;
    if (record?.credentials) {
      const creds = record.credentials as CourierCredentials;
      if (courier === "pathao") {
        maskedCredentials = maskPathaoCredentials(creds as PathaoCredentials);
      } else if (courier === "paperfly") {
        maskedCredentials = { username: (creds as PaperflyCredentials).username };
      } else if (courier === "steadfast") {
        maskedCredentials = maskSteadfastCredentials(
          creds as SteadfastCredentials,
        );
      } else if (courier === "redx") {
        const redxCreds = creds as RedxCredentials;
        maskedCredentials = { phone: redxCreds.phone };
      }
    }

    return createSuccessResponse({
      courier,
      connected: isConnected,
      hasCredentials: !!record,
      credentials: maskedCredentials,
      lastAuthenticatedAt: record?.authData?.lastAuthenticatedAt || null,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courier: string }> },
) {
  try {
    const session = await requireCourierSettingsAccess();

    const { courier } = await params;

    if (!VALID_COURIERS.includes(courier as CourierType)) {
      throw new NotFoundError(`Invalid courier: ${courier}`);
    }

    const body = await request.json();

    await connectToDatabase();

    // Edit the shared record, whoever saved it
    const existing = await findSharedCourierCredential(courier as CourierType);

    let credentials: CourierCredentials;

    if (courier === "steadfast") {
      // Blank secret fields keep the saved values
      const merged = mergeSteadfastCredentials(
        existing?.credentials as SteadfastCredentials | undefined,
        body,
      );
      credentials =
        CourierCredentialValidation.steadfastCredentialSchema.parse(merged);
    } else if (courier === "pathao") {
      // Blank secret fields keep the saved values
      const merged = mergePathaoCredentials(
        existing?.credentials as PathaoCredentials | undefined,
        body,
      );
      credentials =
        CourierCredentialValidation.pathaoCredentialSchema.parse(merged);
    } else if (existing && !body.password) {
      const existingCreds = existing.credentials as CourierCredentials;
      credentials = { ...existingCreds };

      if (courier === "paperfly") {
        if (body.username) (credentials as PaperflyCredentials).username = body.username;
      } else if (courier === "redx") {
        if (body.phone) (credentials as RedxCredentials).phone = body.phone;
      }
    } else {
      const credentialSchema = getCredentialSchema(courier as CourierType);
      credentials = credentialSchema.parse(body) as unknown as CourierCredentials;
    }

    // New credentials need a new login, so the saved session is dropped.
    // Without a shared record, upsert on (userId, courier): an inactive record
    // of this user would otherwise break the unique index.
    const saved = existing
      ? await CourierCredentialModel.findByIdAndUpdate(
          existing._id,
          { $set: { credentials, authData: {}, isActive: true } },
          { new: true },
        )
      : await CourierCredentialModel.findOneAndUpdate(
          { userId: session.user._id, courier: courier as CourierType },
          { $set: { credentials, authData: {}, isActive: true } },
          { new: true, upsert: true },
        );

    revalidatePath("/settings/couriers");

    return createSuccessResponse(
      {
        courier,
        connected: false,
        hasCredentials: true,
        _id: saved?._id,
      },
      StatusCodes.CREATED,
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ courier: string }> },
) {
  try {
    await requireCourierSettingsAccess();

    const { courier } = await params;

    if (!VALID_COURIERS.includes(courier as CourierType)) {
      throw new NotFoundError(`Invalid courier: ${courier}`);
    }

    await connectToDatabase();

    // Every record for the courier: otherwise an older one would silently
    // become the shared credentials
    const result = await CourierCredentialModel.deleteMany({
      courier: courier as CourierType,
    });

    revalidatePath("/settings/couriers");

    return createSuccessResponse({
      courier,
      deleted: result.deletedCount > 0,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
