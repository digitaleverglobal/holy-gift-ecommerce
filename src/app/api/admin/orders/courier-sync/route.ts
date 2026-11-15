import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  COURIER_SYNC_MAX_ORDERS,
  syncOrdersWithCourier,
} from "@/lib/services/courierStatusSync";

/**
 * Bulk courier status sync. Re-reads the live status of each selected order
 * from Pathao/Steadfast and applies the webhook status transitions for any
 * event the panel missed (e.g. the courier webhook was not connected).
 */
export async function POST(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json(sendResponse(false, "Unauthorized"), { status: 401 });
  }
  if (!(await hasPermission(PERMISSIONS.ORDER.COURIER_STATUS_SYNC))) {
    return NextResponse.json(
      sendResponse(false, "You do not have permission to sync courier status"),
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const orderIds = (body as { order_ids?: unknown }).order_ids;

  if (
    !Array.isArray(orderIds) ||
    orderIds.length === 0 ||
    !orderIds.every((id) => typeof id === "string" && id.length > 0)
  ) {
    return NextResponse.json(
      sendResponse(false, "order_ids must be a non-empty array of order IDs"),
      { status: 400 }
    );
  }
  if (orderIds.length > COURIER_SYNC_MAX_ORDERS) {
    return NextResponse.json(
      sendResponse(
        false,
        `Maximum ${COURIER_SYNC_MAX_ORDERS} orders allowed per sync`
      ),
      { status: 400 }
    );
  }

  try {
    const { results, syncedAt } = await syncOrdersWithCourier(orderIds);

    const updated = results.filter((result) => result.newOrderStatus).length;
    const failed = results.filter((result) => result.error).length;
    const skipped = results.filter((result) => result.skipped).length;

    const parts: string[] = [];
    if (updated) parts.push(`${updated} updated`);
    if (skipped) parts.push(`${skipped} not moved`);
    if (failed) parts.push(`${failed} failed`);

    return NextResponse.json(
      sendResponse(true, `Courier sync finished: ${parts.join(", ")}`, {
        results,
        syncedAt,
      })
    );
  } catch (error) {
    console.error("[Courier Sync] Failed:", error);
    return NextResponse.json(
      sendResponse(
        false,
        error instanceof Error ? error.message : "Courier sync failed"
      ),
      { status: 500 }
    );
  }
}
