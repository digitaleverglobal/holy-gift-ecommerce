import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import { connectToDatabase } from "@/database/db";
import { IntegrationEventModel } from "@/features/admin/integrations/schema/integrationEvent.schema";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { checkUserPermission } from "@/lib/permissions/checkPermission";

// GET - WooCommerce/Shopify webhook events received for one order, newest
// first, with their parsed payload. Pass ?raw=true to include the exact
// request body as received. Events expire after the webhook raw retention
// period (WOO_/SHOPIFY_WEBHOOK_RAW_RETENTION_DAYS).
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await connectToDatabase();

    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });
    if (!token || !token.user) {
      throw new AuthenticationError("Unauthorized");
    }

    // Raw payloads carry full customer details, so assignees alone are not
    // enough here.
    const currentUser = token.user as any;
    const permissionCheck = await checkUserPermission(
      currentUser._id,
      PERMISSIONS.ORDER.ALL,
    );
    if (!permissionCheck.isSuperAdmin && !permissionCheck.hasPermission) {
      throw new AuthorizationError(
        "You need ORDER_ALL permission to view order payloads.",
      );
    }

    const { id } = await params;
    if (!mongoose.isValidObjectId(id)) {
      throw new NotFoundError("Order not found");
    }
    const order = await OrderModel.findById(id)
      .select("connected_store_id external_order_id")
      .lean();
    if (!order) {
      throw new NotFoundError("Order not found");
    }
    if (!order.connected_store_id || !order.external_order_id) {
      return createSuccessResponse([]);
    }

    const includeRaw = request.nextUrl.searchParams.get("raw") === "true";
    const events = await IntegrationEventModel.find({
      connected_store_id: order.connected_store_id,
      direction: "inbound",
      external_resource_id: order.external_order_id,
      event_type: { $regex: /^orders?[./]/ },
    })
      .select(includeRaw ? "+raw_payload" : "")
      .sort({ first_received_at: -1 })
      .limit(100)
      .lean();

    // lean() returns Buffer fields as BSON Binary; unwrap to decode the body.
    const payloads = events.map((event) => {
      const raw = event.raw_payload as any;
      return {
        ...event,
        raw_payload:
          includeRaw && raw
            ? Buffer.from(raw.buffer ?? raw).toString("utf8")
            : undefined,
      };
    });

    return createSuccessResponse(payloads);
  } catch (error) {
    return handleApiError(error);
  }
}
