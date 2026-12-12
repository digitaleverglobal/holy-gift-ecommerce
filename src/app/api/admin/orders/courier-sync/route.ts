import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { classifySteadfastStatus } from "@/lib/delivery/steadfastStatus";
import {
  COURIER_SYNC_MAX_ORDERS,
  syncOrdersWithCourier,
  type CourierSyncOptions,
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
  const requestedMode = (body as { mode?: unknown }).mode;
  if (
    requestedMode !== undefined &&
    requestedMode !== "full" &&
    requestedMode !== "status_only" &&
    requestedMode !== "dry_run"
  ) {
    return NextResponse.json(
      sendResponse(false, "mode must be full, status_only or dry_run"),
      { status: 400 }
    );
  }
  // Every explicit mode, full included, never guesses a Steadfast account and
  // paces the API calls. Only a request without a mode keeps the webhook defaults.
  const options: CourierSyncOptions =
    requestedMode === undefined
      ? {}
      : { mode: requestedMode, requireKnownAccount: true, delayMs: 500 };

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
    const { results, syncedAt } = await syncOrdersWithCourier(orderIds, options);

    // Split the outcomes so "not moved" says why: most orders are still with
    // the courier (in review / pending / hold), which is not a problem.
    const updated = results.filter(
      (result) => result.newOrderStatus || result.courierChanged
    ).length;
    const failed = results.filter((result) => result.error).length;
    const notMoved = results.filter(
      (result) => result.skipped && !result.newOrderStatus && !result.error
    );
    const stillWithCourier = notMoved.filter(
      (result) =>
        result.courier === "steadfast" &&
        !!result.courierStatus &&
        classifySteadfastStatus(result.courierStatus) === "in_flight"
    ).length;
    const alreadyUpToDate = notMoved.filter(
      (result) =>
        result.skipped?.startsWith("Already synced") &&
        !(
          result.courier === "steadfast" &&
          !!result.courierStatus &&
          classifySteadfastStatus(result.courierStatus) === "in_flight"
        )
    ).length;
    const otherNotMoved = notMoved.length - stillWithCourier - alreadyUpToDate;

    const parts: string[] = [];
    if (updated) parts.push(`${updated} updated`);
    if (stillWithCourier) parts.push(`${stillWithCourier} still with courier`);
    if (alreadyUpToDate) parts.push(`${alreadyUpToDate} already up to date`);
    if (otherNotMoved) parts.push(`${otherNotMoved} not moved`);
    if (failed) parts.push(`${failed} failed`);

    return NextResponse.json(
      sendResponse(true, `Courier sync finished: ${parts.join(", ") || "nothing to update"}`, {
        results,
        syncedAt,
        summary: {
          updated,
          stillWithCourier,
          alreadyUpToDate,
          otherNotMoved,
          failed,
        },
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
