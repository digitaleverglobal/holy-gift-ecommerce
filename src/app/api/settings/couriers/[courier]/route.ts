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
  ICourierCredential,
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
import { hasSteadfastApiKeys } from "@/lib/couriers/steadfastScore";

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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courier: string }> },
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
    }).lean<ICourierCredential>();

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
      if (courier === "pathao" || courier === "paperfly") {
        const pathaoCreds = creds as PathaoCredentials;
        maskedCredentials = { username: pathaoCreds.username };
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
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const { courier } = await params;

    if (!VALID_COURIERS.includes(courier as CourierType)) {
      throw new NotFoundError(`Invalid courier: ${courier}`);
    }

    const body = await request.json();

    await connectToDatabase();

    const existing = await CourierCredentialModel.findOne({
      userId: session.user._id,
      courier: courier as CourierType,
    });

    let credentials: CourierCredentials;

    if (courier === "steadfast") {
      // Blank secret fields keep the saved values
      const merged = mergeSteadfastCredentials(
        existing?.credentials as SteadfastCredentials | undefined,
        body,
      );
      credentials =
        CourierCredentialValidation.steadfastCredentialSchema.parse(merged);
    } else if (existing && !body.password) {
      const existingCreds = existing.credentials as CourierCredentials;
      credentials = { ...existingCreds };

      if (courier === "pathao" || courier === "paperfly") {
        if (body.username) (credentials as PathaoCredentials).username = body.username;
      } else if (courier === "redx") {
        if (body.phone) (credentials as RedxCredentials).phone = body.phone;
      }
    } else {
      const credentialSchema = getCredentialSchema(courier as CourierType);
      credentials = credentialSchema.parse(body) as unknown as CourierCredentials;
    }

    if (existing) {
      await CourierCredentialModel.deleteOne({
        _id: existing._id,
      });
    }

    const newRecord = await CourierCredentialModel.create({
      userId: session.user._id,
      courier: courier as CourierType,
      credentials,
      authData: {},
      isActive: true,
    });

    revalidatePath("/settings/couriers");

    return createSuccessResponse(
      {
        courier,
        connected: false,
        hasCredentials: true,
        _id: newRecord._id,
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
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const { courier } = await params;

    if (!VALID_COURIERS.includes(courier as CourierType)) {
      throw new NotFoundError(`Invalid courier: ${courier}`);
    }

    await connectToDatabase();

    const result = await CourierCredentialModel.deleteOne({
      userId: session.user._id,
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
