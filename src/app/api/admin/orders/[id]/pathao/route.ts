import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import mongoose from "mongoose";
import { connectToDatabase } from "@/database/db";
import { OrderModel, ProductVariantModel } from "@/database/models";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { OrderItemModel } from "@/features/admin/orders/schema/orderSchema";
import OrderNoteModel from "@/features/admin/orders/schema/noteSchema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { updateOrderItemsStock } from "@/features/admin/orders/services/orderStockService";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getServerAuthSession } from "@/lib/authOptions";
import { PathaoApiError, PathaoService } from "@/lib/delivery/pathao";
import { buildPathaoOrderRequest, pathaoMerchantOrderId } from "@/lib/delivery/pathaoOrder";
import { sendResponse } from "@/utils/sendResponse";
import { getCodIntegrityError } from "@/lib/orders/codIntegrity";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { hasAnyPermission, permissionDeniedMessage } from "@/lib/permissions/server";

// Single send from order details, or the bulk sender on the order list.
const COURIER_SEND_PERMISSIONS = [
  PERMISSIONS.ORDER.SEND_TO_COURIER,
  PERMISSIONS.ORDER.BULK_COURIER_SUBMISSION,
];

// A send that got no answer from Pathao keeps the order locked this long, so
// it is not resent before the order.created webhook has had time to arrive.
const SEND_LOCK_MS = 5 * 60 * 1000;

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json(sendResponse(false, "Unauthorized"), { status: 401 });
  }
  if (!(await hasAnyPermission(COURIER_SEND_PERMISSIONS))) {
    return NextResponse.json(
      sendResponse(false, permissionDeniedMessage([PERMISSIONS.ORDER.SEND_TO_COURIER])),
      { status: 403 },
    );
  }

  const orderId = (await params).id;
  if (!mongoose.isValidObjectId(orderId)) {
    return NextResponse.json(sendResponse(false, "Order not found"), { status: 404 });
  }

  const body = await request.json().catch(() => ({}));
  const { account_id, note, alternative_phone, item_weight, delivery_type } = body as {
    account_id?: string;
    note?: string;
    alternative_phone?: string;
    item_weight?: number;
    delivery_type?: 48 | 12;
  };

  await connectToDatabase();
  const order = await OrderModel.findById(orderId).populate({
    path: "customer",
    model: CustomerModel,
  });
  if (!order) {
    return NextResponse.json(sendResponse(false, "Order not found"), { status: 404 });
  }
  if (order.order_status !== "confirmed") {
    return NextResponse.json(
      sendResponse(false, "Order must be confirmed before sending to Pathao"),
      { status: 400 },
    );
  }
  if (order.pathao_consignment_id) {
    return NextResponse.json(
      sendResponse(false, "Order has already been sent to Pathao", {
        consignment_id: order.pathao_consignment_id,
      }),
      { status: 400 },
    );
  }
  if (order.steadfast_consignment_id) {
    return NextResponse.json(
      sendResponse(false, "Order has already been sent to Steadfast"),
      { status: 400 },
    );
  }
  // amount_to_collect = due_amount; refuse when paid + due != grand_total
  const codError = getCodIntegrityError(order);
  if (codError) {
    return NextResponse.json(sendResponse(false, codError), { status: 400 });
  }

  let pathao: PathaoService;
  let storeId: number;
  try {
    pathao = await PathaoService.getInstance(account_id);
    storeId = pathao.storeId;
  } catch (error) {
    return NextResponse.json(
      sendResponse(false, error instanceof Error ? error.message : "Pathao account error"),
      { status: 400 },
    );
  }

  const orderItems = await OrderItemModel.find({ order_id: orderId }).populate({
    path: "product_variant_id",
    model: ProductVariantModel,
    populate: { path: "product_id", model: ProductModel },
  });
  const items = orderItems.map((item: any) => ({
    name:
      item.product_variant_id?.product_id?.name ||
      item.product_title_snapshot ||
      "Product",
    quantity: item.quantity || 1,
  }));

  // The courier note goes to Pathao as special_instruction. Bulk sends carry no
  // note in the request, so use the order's latest saved courier note.
  let specialInstruction = note?.trim();
  if (!specialInstruction) {
    const courierNote = await OrderNoteModel.findOne({
      order_id: order._id,
      note_type: "courier_note",
      status: "active",
    })
      .sort({ createdAt: -1 })
      .select("content")
      .lean();
    specialInstruction = courierNote?.content?.trim() || undefined;
  }

  // Location IDs are only valid in the environment they were picked in.
  const savedLocation = order.pathao_location;
  const location =
    savedLocation?.city_id &&
    savedLocation?.zone_id &&
    (savedLocation.environment || "live") === pathao.environment
      ? savedLocation
      : undefined;

  const pathaoOrder = buildPathaoOrderRequest({
    order: order.toObject(),
    items,
    storeId,
    location,
    specialInstruction,
    secondaryPhone: alternative_phone,
    itemWeight: typeof item_weight === "number" ? item_weight : undefined,
    deliveryType: delivery_type === 12 ? 12 : 48,
  });
  const validationErrors = PathaoService.validateOrder(pathaoOrder);
  if (validationErrors.length) {
    return NextResponse.json(
      sendResponse(false, `Cannot send to Pathao: ${validationErrors.join("; ")}`, {
        order_data: pathaoOrder,
      }),
      { status: 400 },
    );
  }

  // Claim the order atomically: a double click or two staff members sending at
  // once must not create two parcels.
  const now = new Date();
  const claimed = await OrderModel.findOneAndUpdate(
    {
      _id: order._id,
      order_status: "confirmed",
      pathao_consignment_id: { $exists: false },
      steadfast_consignment_id: { $exists: false },
      $or: [
        { pathao_send_started_at: { $exists: false } },
        { pathao_send_started_at: null },
        { pathao_send_started_at: { $lt: new Date(now.getTime() - SEND_LOCK_MS) } },
      ],
    },
    {
      $set: {
        pathao_send_started_at: now,
        pathao_merchant_order_id: pathaoMerchantOrderId(order),
        pathao_account_id: pathao.accountId,
        pathao_store_id: String(storeId),
      },
    },
    { new: true },
  );
  if (!claimed) {
    return NextResponse.json(
      sendResponse(
        false,
        "This order is already being sent to a courier. Wait a few minutes and refresh.",
      ),
      { status: 409 },
    );
  }

  const headerList = await headers();
  const req = { headers: headerList };

  try {
    const created = await pathao.createOrder(pathaoOrder);

    // The order.created webhook can arrive before this line and link the
    // parcel itself (reducing stock there); only the side that links it
    // reduces stock.
    const linked = await OrderModel.updateOne(
      { _id: order._id, pathao_consignment_id: { $exists: false } },
      {
        $set: {
          pathao_consignment_id: created.consignment_id,
          pathao_status: created.order_status,
          pathao_delivery_fee: created.delivery_fee,
          pathao_sent_at: new Date(),
          courier: "pathao",
          courier_inv_id: created.consignment_id,
          courier_status: created.order_status,
          order_status: "in_courier",
          courier_submitted_at: new Date(),
        },
        $unset: { pathao_send_started_at: "" },
      },
    );

    if (linked.modifiedCount > 0) {
      await updateOrderItemsStock(
        req,
        session,
        orderId,
        "reduce",
        "Order sent to Pathao - reducing stock (negative stock allowed)",
      );
    }

    await logUserActivity(req, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "update",
      entityType: "Order",
      entityId: orderId,
      description: `Sent order to Pathao courier service using account ${pathao.accountName}`,
      metadata: {
        orderId,
        consignment_id: created.consignment_id,
        merchant_order_id: pathaoOrder.merchant_order_id,
        pathao_status: created.order_status,
        delivery_fee: created.delivery_fee,
        order_status: "in_courier",
        account_id: pathao.accountId,
        sandbox: pathao.sandbox,
      },
    });

    return NextResponse.json(
      sendResponse(true, "Order successfully sent to Pathao", {
        consignment_id: created.consignment_id,
        status: created.order_status,
        delivery_fee: created.delivery_fee,
        account_id: pathao.accountId,
      }),
    );
  } catch (error) {
    const pathaoError =
      error instanceof PathaoApiError
        ? error
        : new PathaoApiError(
            error instanceof Error ? error.message : "Unknown error",
            500,
            true,
          );

    // A definite rejection created nothing, so release the order for another
    // try. An uncertain failure keeps the lock until the webhook can link the
    // parcel or the lock expires.
    if (!pathaoError.uncertain) {
      await OrderModel.updateOne(
        { _id: order._id, pathao_consignment_id: { $exists: false } },
        { $unset: { pathao_send_started_at: "", pathao_merchant_order_id: "" } },
      );
    }

    const details = pathaoError.errors
      ? Object.entries(pathaoError.errors)
          .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(", ") : messages}`)
          .join("; ")
      : "";
    const message = pathaoError.uncertain
      ? `${pathaoError.message} The order stays locked for 5 minutes; if Pathao created the parcel, it will be linked automatically.`
      : details
        ? `${pathaoError.message}. Details: ${details}`
        : pathaoError.message;

    await logUserActivity(req, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "update",
      entityType: "Order",
      entityId: orderId,
      description: "Failed to send order to Pathao courier service",
      metadata: {
        orderId,
        error: message,
        status: pathaoError.status,
        uncertain: pathaoError.uncertain,
        account_id: pathao.accountId,
      },
    });

    // Pathao's own 401/403 must not reach the browser as ours, or the client
    // would treat it as an expired session.
    return NextResponse.json(
      sendResponse(false, message, {
        order_data: pathaoOrder,
        pathao_status_code: pathaoError.status,
      }),
      { status: pathaoError.uncertain ? 504 : 400 },
    );
  }
}
