import { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import { connectToDatabase } from "@/database/db";
// Imported so the Order model is registered for populate() below
import "@/features/admin/orders/schema/orderSchema";
import { TrackingHistoryModel } from "@/features/admin/orders/schema/trackingHistorySchema";
import { WebhookDeadLetterModel } from "@/features/admin/orders/schema/webhookDeadLetterSchema";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  AuthenticationError,
  AuthorizationError,
  ValidationError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { checkUserPermission } from "@/lib/permissions/checkPermission";

const MAX_LIMIT = 100;

// GET - Steadfast webhook events we recorded, newest first, for the admin log.
//   ?view=events (default) | dead_letters
//   &page &limit
//   &consignment_id=<number>        (events only)
//   &notification_type=<type>       (events only, e.g. cancel_request)
//   &raw=true                       include the payload as received
// Payloads carry customer details, so this needs ORDER_ALL like the
// order payload viewer does.
export async function GET(request: NextRequest) {
  try {
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });
    if (!token || !token.user) {
      throw new AuthenticationError("Unauthorized");
    }

    const currentUser = token.user as any;
    const permissionCheck = await checkUserPermission(
      currentUser._id,
      PERMISSIONS.ORDER.ALL,
    );
    if (!permissionCheck.isSuperAdmin && !permissionCheck.hasPermission) {
      throw new AuthorizationError(
        "You need ORDER_ALL permission to view webhook events.",
      );
    }

    await connectToDatabase();

    const params = request.nextUrl.searchParams;
    const page = Math.max(1, Number(params.get("page")) || 1);
    const limit = Math.min(
      MAX_LIMIT,
      Math.max(1, Number(params.get("limit")) || 25),
    );
    const skip = (page - 1) * limit;
    const includeRaw = params.get("raw") === "true";

    if (params.get("view") === "dead_letters") {
      const filter = { provider: "steadfast" };
      const [items, total] = await Promise.all([
        WebhookDeadLetterModel.find(filter)
          .select(includeRaw ? "" : "-payload")
          .sort({ received_at: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        WebhookDeadLetterModel.countDocuments(filter),
      ]);
      return createSuccessResponse({ items, total, page, limit });
    }

    // Pathao events share the TrackingHistory collection; leave them out.
    // The stored notification_type only has two values, so the real Steadfast
    // type is read from the payload.
    const filter: Record<string, unknown> = { courier: { $ne: "pathao" } };

    const consignmentId = params.get("consignment_id");
    if (consignmentId) {
      const parsed = Number(consignmentId);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new ValidationError("consignment_id must be a positive whole number");
      }
      filter.consignment_id = parsed;
    }

    const notificationType = params.get("notification_type");
    if (notificationType) {
      if (!/^[a-z_]{1,40}$/.test(notificationType)) {
        throw new ValidationError("notification_type is not valid");
      }
      filter["raw_payload.notification_type"] = notificationType;
    }

    const [items, total] = await Promise.all([
      TrackingHistoryModel.find(filter)
        .select(includeRaw ? "" : "-raw_payload")
        .populate({ path: "order_id", select: "invoice_id order_status" })
        .sort({ webhook_received_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      TrackingHistoryModel.countDocuments(filter),
    ]);

    return createSuccessResponse({ items, total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
}
