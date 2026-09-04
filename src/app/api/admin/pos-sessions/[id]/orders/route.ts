import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { POSSessionModel } from "@/features/admin/pos/schema/posSchema";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({
        session: null,
        orders: [],
        statistics: { totalOrders: 0, totalSales: 0, totalItems: 0 },
        pagination: { page: 1, limit: 10, total: 0, totalPages: 0 },
      });
    }

    // Connect to database
    await connectToDatabase();

    const { id } = await params;

    // Get query parameters for pagination
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const skip = (page - 1) * limit;

    // Verify POS session exists
    const posSession = await POSSessionModel.findById(id)
      .populate({ path: "opened_by", model: AdminModel, select: "name email" })
      .populate({ path: "closed_by", model: AdminModel, select: "name email" })
      .lean();

    if (!posSession) {
      throw new NotFoundError("POS session not found");
    }

    // Get orders for this POS session with pagination
    const [orders, totalOrders] = await Promise.all([
      OrderModel.find({
        pos_id: id,
        order_type: "pos",
      })
        .populate({
          path: "customer",
          model: CustomerModel,
          select: "name phone district address alternative_phone",
        })
        .select(
          "invoice_id customer order_status payment_status grand_total subtotal discount_amount createdAt payment_method"
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      OrderModel.countDocuments({
        pos_id: id,
        order_type: "pos",
      }),
    ]);

    // Get order items for these orders
    const orderIds = orders.map((order) => order._id);
    const orderItemsMap = new Map();

    if (orderIds.length > 0) {
      const orderItems = await OrderItemModel.find({
        order_id: { $in: orderIds },
      })
        .populate({
          path: "product_variant_id",
          populate: {
            path: "product_id",
            select: "title images",
          },
        })
        .select(
          "order_id product_variant_id quantity unit_price grand_total discount_amount return_quantity"
        )
        .lean();

      // Group items by order_id
      orderItems.forEach((item) => {
        const orderId = item.order_id.toString();
        if (!orderItemsMap.has(orderId)) {
          orderItemsMap.set(orderId, []);
        }
        orderItemsMap.get(orderId).push(item);
      });
    }

    // Combine orders with their items
    const ordersWithItems = orders.map((order) => ({
      ...order,
      items: orderItemsMap.get(order._id.toString()) || [],
    }));

    // Calculate statistics
    const totalSales = orders.reduce(
      (sum, order) => sum + (order.grand_total || 0),
      0
    );
    const totalItems = Array.from(orderItemsMap.values()).reduce(
      (sum, items) =>
        sum + items.reduce((s: number, item: any) => s + item.quantity, 0),
      0
    );

    const pagination = {
      page,
      limit,
      total: totalOrders,
      totalPages: Math.ceil(totalOrders / limit),
    };

    return createSuccessResponse({
      session: posSession,
      orders: ordersWithItems,
      statistics: {
        totalOrders,
        totalSales,
        totalItems,
      },
      pagination,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
