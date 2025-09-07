import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { OrderCreateSchema } from "@/features/admin/orders/validation/orderValidation";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import mongoose from "mongoose";
import { OrderSourceModel } from "@/features/admin/generalSettings/orderSource/schema/orderSourceModel";
import { OrderTagModel } from "@/features/admin/generalSettings/orderTag/schema/ordertagModel";
import { CustomerTagModel } from "@/features/admin/generalSettings/customerTag/schema/customerTagModel";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { CouponModel } from "@/features/admin/coupons/schema/coupon.schema";

function parseDate(dateStr: string | null | undefined, fallback: Date) {
  if (!dateStr) return fallback;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? fallback : d;
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    await connectToDatabase();
    const body = await request.json();
    const validated = await validateRequestBody(
      { json: async () => body } as any,
      OrderCreateSchema
    );
    // Create order
    const { items, ...orderData } = validated;
    const order = new OrderModel(orderData);
    await order.save();
    // Create order items
    const itemDocs = await Promise.all(
      items.map(async (item) => {
        const itemDoc = new OrderItemModel({ ...item, order_id: order._id });
        await itemDoc.save();
        return itemDoc.toJSON();
      })
    );
    // Attach items to order response
    const orderJson = order.toJSON();
    const responseOrder = { ...orderJson, items: itemDocs };
    return createSuccessResponse(
      responseOrder,
      StatusCodes.CREATED,
      "Order created successfully."
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    await connectToDatabase();
    console.log(mongoose.modelNames()); // Should include "OrderSource", "Order", "OrderItem", etc.
    const url = new URL(request.url);
    const params = url.searchParams;

    // Default: last 30 days
    const now = new Date();
    const defaultFrom = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const createdFrom = parseDate(params.get("created_from"), defaultFrom);
    const createdTo = parseDate(params.get("created_to"), now);
    const courierFrom = params.get("courier_from")
      ? parseDate(params.get("courier_from"), defaultFrom)
      : undefined;
    const courierTo = params.get("courier_to")
      ? parseDate(params.get("courier_to"), now)
      : undefined;

    // Filters
    const filter: any = {
      createdAt: { $gte: createdFrom, $lte: createdTo },
    };
    if (courierFrom || courierTo) {
      filter.courier_submitted_at = {};
      if (courierFrom) filter.courier_submitted_at.$gte = courierFrom;
      if (courierTo) filter.courier_submitted_at.$lte = courierTo;
    }
    if (params.get("assigned_to"))
      filter.assigned_to = params.get("assigned_to");
    if (params.get("order_status"))
      filter.order_status = params.get("order_status");
    if (params.get("order_source"))
      filter.order_source = params.get("order_source");
    if (params.get("order_tag")) filter.order_tag = params.get("order_tag");
    if (params.get("courier")) filter.courier = params.get("courier");
    if (params.get("courier_status"))
      filter.courier_status = params.get("courier_status");
    if (params.get("courier_charge_to_me"))
      filter.courier_charge_to_me = Number(params.get("courier_charge_to_me"));
    if (params.get("district")) filter.district = params.get("district");
    if (params.get("payment_status"))
      filter.payment_status = params.get("payment_status");

    // Pagination
    const page = Number(params.get("page")) || 1;
    const limit = Number(params.get("limit")) || 20;
    const skip = (page - 1) * limit;

    // Product variant filter (via items)
    let orderIdsWithProductVariant: string[] | undefined = undefined;
    if (params.get("product_variant_id")) {
      const items = await OrderItemModel.find(
        { product_variant_id: params.get("product_variant_id") },
        "order_id"
      );
      orderIdsWithProductVariant = items.map((item: any) =>
        String(item.order_id)
      );
      if (orderIdsWithProductVariant.length > 0) {
        filter._id = { $in: orderIdsWithProductVariant };
      } else {
        // No orders match, return empty
        return createSuccessResponse({ data: [], total: 0, page, limit });
      }
    }

    // Query
    const total = await OrderModel.countDocuments(filter);
    const orders = await OrderModel.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: "order_source", model: OrderSourceModel })
      .populate({ path: "order_tag", model: OrderTagModel })
      .populate({ path: "customer_tag", model: CustomerTagModel })
      .populate({ path: "assigned_to", model: AdminModel })
      .populate({ path: "assign_by", model: AdminModel })
      .populate({ path: "coupon_id", model: CouponModel })
      .populate({ path: "items", model: OrderItemModel });
    // .populate(
    //   "order_source order_tag customer_tag assigned_to assign_by coupon_id items"
    // );

    return createSuccessResponse({ data: orders, total, page, limit });
  } catch (error) {
    return handleApiError(error);
  }
}
