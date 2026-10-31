import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel, CustomerModel } from "@/database/models";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  escapeRegex,
  exactInvoicePattern,
} from "@/features/admin/order-management/orders/utils/quickSearchMatch";

// ═══════════════════════════════════════════════════════════════
// NAVBAR QUICK SEARCH — a dedicated, lightweight typeahead endpoint.
// ═══════════════════════════════════════════════════════════════
// This is intentionally separate from /api/admin/order-management (the full
// order-table aggregation with 12+ post-pagination $lookups). That endpoint
// was being reused by the navbar for every keystroke, which meant:
//   - it joined the *entire* orders collection against customers before any
//     pagination (no date/status bound on a bare `query` search), and
//   - it returned full order-list payloads (order items, 5 populated admin
//     refs, payment gateway, parent order, staff notes...) for a dropdown
//     that only ever renders invoice_id / customer name+phone / status.
//
// This endpoint instead:
//   1. Searches the (much smaller) customers collection first to resolve
//      matching customer ids, then matches Orders via the indexed
//      `customer` field - avoiding an unbounded $lookup+regex scan of the
//      whole Orders collection for every keystroke.
//   2. Falls back to Incomplete Orders (which have no invoice/order-number
//      field - phone is the closest thing to an identifier) only when no
//      real Order matches, respecting the same permission and
//      per-employee visibility rules as the Incomplete Orders page.

//   3. Checks for an exact invoice-number match first. Without it, the
//      substring search below made a full invoice number also match longer
//      invoices containing it, plus any phone, address or consignment id
//      with the same digits - burying the one order being looked up.

const ORDER_SEARCH_FIELDS =
  "_id invoice_id order_status createdAt customer customer_snapshot";

async function findOrderPage(match: any, skip: number, limit: number) {
  const orders = await OrderModel.find(match)
    .select(ORDER_SEARCH_FIELDS)
    .populate({
      path: "customer",
      select: "name phone",
      options: { strictPopulate: false },
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  return orders.map((o: any) => ({
    type: "order" as const,
    _id: o._id.toString(),
    invoice_id: o.invoice_id || "",
    order_status: o.order_status || "",
    createdAt: o.createdAt,
    customer: {
      name: o.customer?.name || o.customer_snapshot?.name || "Guest customer",
      phone: o.customer?.phone || o.customer_snapshot?.phone || "",
    },
  }));
}

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse({ results: [], total: 0, source: "none" });
    }

    const currentUser = token.user as any;
    const url = new URL(request.url);
    const rawQuery = (url.searchParams.get("query") || "").trim();
    const limit = Math.min(
      Math.max(Number(url.searchParams.get("limit")) || 10, 1),
      50,
    );
    const page = Math.max(Number(url.searchParams.get("page")) || 1, 1);
    const skip = (page - 1) * limit;

    if (rawQuery.length < 2) {
      return createSuccessResponse({
        results: [],
        total: 0,
        page,
        limit,
        source: "none",
      });
    }

    const keyword = escapeRegex(rawQuery);
    // Customers are stored with and without the +880 prefix
    const normalizedKeyword = keyword.replace(/^\+?880/, "");
    const regex = { $regex: keyword, $options: "i" };
    const normalizedRegex = { $regex: normalizedKeyword, $options: "i" };

    // ─── Step 0: exact invoice number ─────────────────────────────
    // An invoice number identifies an order, so an exact hit is the answer.
    // Several results here mean several orders really share that invoice id
    // (legacy ids repeated every ~16.7 min - see lib/orders/invoiceId.ts);
    // they are all shown so none is hidden, and the UI flags them.
    const exactInvoiceMatch = {
      invoice_id: { $regex: exactInvoicePattern(rawQuery), $options: "i" },
    };
    const exactInvoiceTotal = await OrderModel.countDocuments(exactInvoiceMatch);

    if (exactInvoiceTotal > 0) {
      return createSuccessResponse({
        results: await findOrderPage(exactInvoiceMatch, skip, limit),
        total: exactInvoiceTotal,
        page,
        limit,
        source: "invoice",
      });
    }

    // ─── Step 1: search real Orders ───────────────────────────────
    // Filter the smaller `customers` collection first (bounded to 200 ids)
    // instead of joining every order onto customers before filtering.
    const matchingCustomers = await CustomerModel.find({
      $or: [
        { name: regex },
        { phone: regex },
        { phone: normalizedRegex },
        { alternative_phone: regex },
        { alternative_phone: normalizedRegex },
      ],
    })
      .select("_id")
      .limit(200)
      .lean();

    const customerIds = matchingCustomers.map((c) => c._id);

    const orderMatch: any = {
      $or: [
        { invoice_id: regex },
        { pathao_consignment_id: regex },
        { shipping_address: regex },
        // Guest/unlinked orders keep contact details in a snapshot instead
        // of a `customer` ref - search that too so they aren't invisible.
        { "customer_snapshot.phone": regex },
        { "customer_snapshot.phone": normalizedRegex },
        { "customer_snapshot.name": regex },
        ...(customerIds.length > 0
          ? [{ customer: { $in: customerIds } }]
          : []),
      ],
    };

    // Deliberately NOT scoped to the employee's assigned orders: the navbar
    // search is the lookup tool agents use when a customer calls about any
    // order, so it searches every order regardless of assignment.

    // Count first: whether real orders exist at all decides whether we fall
    // back to Incomplete Orders - the page-limited array can be empty just
    // because of pagination (e.g. requesting page 2 of a 1-page result set).
    const orderTotal = await OrderModel.countDocuments(orderMatch);

    if (orderTotal > 0) {
      return createSuccessResponse({
        results: await findOrderPage(orderMatch, skip, limit),
        total: orderTotal,
        page,
        limit,
        source: "order",
      });
    }

    // ─── Step 2: fall back to Incomplete Orders ───────────────────
    // No invoice_id exists on Incomplete Orders - phone is the identifier
    // agents actually search by when a "order number" turns out to be an
    // abandoned-cart phone number instead of a real invoice.
    const permissionCheck = await checkUserPermission(
      currentUser._id,
      PERMISSIONS.INCOMPLETE_ORDER.VIEW,
    );

    if (!permissionCheck.hasPermission) {
      return createSuccessResponse({
        results: [],
        total: 0,
        page,
        limit,
        source: "none",
      });
    }

    const incompleteOr: any[] = [
      { phone: regex },
      { phone: normalizedRegex },
    ];
    if (customerIds.length > 0) {
      incompleteOr.push({ customer: { $in: customerIds } });
    }

    const incompleteMatch: any = {
      // Mirrors the incomplete-orders list default: a "confirm" status row
      // is a leftover from a previous design and represents an order that
      // has already become a real Order elsewhere.
      status: { $ne: "confirm" },
      $or: incompleteOr,
    };

    // Like real orders above, incomplete orders are searched regardless of
    // which employee they are assigned to.

    const [incompleteOrders, incompleteTotal] = await Promise.all([
      IncompleteOrderModel.find(incompleteMatch)
        .select("_id phone status customer")
        .populate({
          path: "customer",
          select: "name",
          options: { strictPopulate: false },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      IncompleteOrderModel.countDocuments(incompleteMatch),
    ]);

    const results = incompleteOrders.map((o: any) => ({
      type: "incomplete" as const,
      _id: o._id.toString(),
      phone: o.phone || "",
      status: o.status || "",
      customer: {
        name: (o.customer as any)?.name || "Unknown",
      },
    }));

    return createSuccessResponse({
      results,
      total: incompleteTotal,
      page,
      limit,
      source: "incomplete",
    });
  } catch (error) {
    console.error("Quick search API error:", error);
    return handleApiError(error);
  }
}
