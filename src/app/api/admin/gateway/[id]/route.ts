import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { UpdateGatewaySchema } from "@/features/admin/gateway/validation/paymentGatewayZodSchema";
import { PaymentGatewayModel } from "@/features/admin/gateway/schema/paymentGatewayModel";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { headers } from "next/headers";

// Non-secret fields recorded (before/after) in the activity log
const AUDIT_FIELDS = [
  "title",
  "status",
  "type",
  "charge_option",
  "percentage_value",
  "fixed_amount",
] as const;
// Secret fields: only *that* they changed is logged, never the value
const CREDENTIAL_FIELDS = [
  "store_id",
  "store_password",
  "app_key",
  "app_secret",
  "username",
  "password",
];

function auditFields(doc: Record<string, any>): Record<string, any> {
  return Object.fromEntries(AUDIT_FIELDS.map((f) => [f, doc[f]]));
}

/** Who switched a gateway on/off was previously untraceable. */
async function logGatewayActivity(
  user: { _id?: string; id?: string; role?: string },
  actionType: "update" | "delete",
  gateway: { _id: unknown },
  log: { description: string; metadata: Record<string, any> },
) {
  try {
    await logUserActivity(
      { headers: await headers() },
      {
        userId: String(user._id ?? user.id),
        role: user.role || "unknown",
        actionType,
        entityType: "PaymentGateway",
        entityId: String(gateway._id),
        description: log.description,
        metadata: log.metadata,
      },
    );
  } catch (error) {
    // Logging must never block the settings change itself
    console.error("Failed to log payment gateway activity:", error);
  }
}

/** The gateway settings pages require SETTINGS_GATEWAY; so does the API. */
async function assertGatewayPermission() {
  if (!(await hasPermission(PERMISSIONS.SETTINGS.GATEWAY))) {
    throw new AuthorizationError(
      "You do not have permission to change payment gateways",
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
    const { id } = await params;
    const gateway = await PaymentGatewayModel.findById(id).lean();
    if (!gateway) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Gateway not found"
      );
    }
    return createSuccessResponse(gateway);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
    await assertGatewayPermission();
    const { id } = await params;

    const body = await request.json();
    // Validate request using discriminated union
    const parsed = UpdateGatewaySchema.parse(body);
    // Find existing gateway
    const gateway = await PaymentGatewayModel.findById(id);
    if (!gateway) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Payment gateway not found"
      );
    }

    // Snapshot the audited fields before merging the update
    const before = auditFields(gateway.toObject());

    // Merge updates
    Object.assign(gateway, parsed);

    // Save with Mongoose pre-validate hooks enforcing:
    // 1. Charge option uniqueness
    // 2. Required fields for bkash/sslcommerz
    // 3. percentage_value / fixed_amount rules
    await gateway.save();

    const after = auditFields(gateway.toObject());
    const changes = Object.fromEntries(
      Object.keys(after)
        .filter((k) => before[k] !== after[k])
        .map((k) => [k, { from: before[k] ?? null, to: after[k] ?? null }]),
    );
    // Credential changes are logged as "changed" only - never their values
    const credentialsChanged = CREDENTIAL_FIELDS.filter(
      (f) => f in (parsed as Record<string, unknown>),
    );
    if (Object.keys(changes).length > 0 || credentialsChanged.length > 0) {
      await logGatewayActivity(session.user, "update", gateway, {
        description:
          changes.status
            ? `Turned payment gateway "${gateway.title}" (${gateway.type}) ${after.status === "active" ? "ON" : "OFF"}`
            : `Updated payment gateway "${gateway.title}" (${gateway.type})`,
        metadata: { changes, credentialsChanged },
      });
    }

    return createSuccessResponse(
      gateway.toJSON(),
      StatusCodes.OK,
      "Payment gateway updated successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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
    await assertGatewayPermission();
    const { id } = await params;
    const gateway = await PaymentGatewayModel.findByIdAndDelete(id);
    if (!gateway) {
      return createSuccessResponse(
        null,
        StatusCodes.NOT_FOUND,
        "Gateway not found"
      );
    }
    await logGatewayActivity(session.user, "delete", gateway, {
      description: `Deleted payment gateway "${gateway.title}" (${gateway.type})`,
      metadata: { deleted: auditFields(gateway.toObject()) },
    });
    return createSuccessResponse({ message: "Gateway deleted" });
  } catch (error) {
    return handleApiError(error);
  }
}
