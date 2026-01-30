"use server";

import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { OrderModel, OrderItemModel } from "@/database/models";

export interface OrderListItem {
  _id: string;
  invoice_id: string;
  order_status: string;
  payment_status: string;
  grand_total: number;
  createdAt: string;
  items_count: number;
}

export interface OrderListResponse {
  success: boolean;
  data?: {
    orders: OrderListItem[];
    hasOrdered: boolean;
  };
  message?: string;
}

/**
 * Get customer orders - checks Customer schema (not CustomerUser)
 */
export const getCustomerOrders = async (): Promise<OrderListResponse> => {
  const session = await getServerAuthSession();

  if (!session?.user) {
    return { success: false, message: "Unauthorized" };
  }

  try {
    await connectToDatabase();

    const customerUser = session.user;

    // Normalize phone number - try both with and without +880 prefix
    const phoneVariants = customerUser.phone
      ? [
          customerUser.phone,
          customerUser.phone.startsWith("0")
            ? `+880${customerUser.phone.slice(1)}`
            : customerUser.phone,
          customerUser.phone.startsWith("+880")
            ? `0${customerUser.phone.slice(4)}`
            : customerUser.phone,
        ]
      : [];

    // Check if customer exists in Customer schema by phone or email
    const customer = await CustomerModel.findOne({
      $or: [
        ...(phoneVariants.length > 0
          ? phoneVariants.map((phone) => ({ phone }))
          : []),
        ...(customerUser.email ? [{ email: customerUser.email }] : []),
      ],
    }).lean();

    // If no customer found in Customer schema, they haven't ordered yet
    if (!customer) {
      return {
        success: true,
        data: {
          orders: [],
          hasOrdered: false,
        },
      };
    }

    // Fetch orders for this customer
    const orders = await OrderModel.find({ customer: (customer as any)._id })
      .select("invoice_id order_status payment_status grand_total createdAt")
      .sort({ createdAt: -1 })
      .lean();

    // Get items count for each order
    const ordersWithCount = await Promise.all(
      orders.map(async (order) => {
        const itemsCount = await OrderItemModel.countDocuments({
          order_id: order._id,
        });

        return {
          _id: order._id.toString(),
          invoice_id: order.invoice_id || "N/A",
          order_status: order.order_status,
          payment_status: order.payment_status || "unpaid",
          grand_total: order.grand_total,
          createdAt: order.createdAt?.toISOString() || new Date().toISOString(),
          items_count: itemsCount,
        };
      })
    );

    return {
      success: true,
      data: {
        orders: ordersWithCount,
        hasOrdered: true,
      },
    };
  } catch (error: any) {
    console.error("Orders fetch error:", error);
    return {
      success: false,
      message: error?.message || "Failed to fetch orders",
    };
  }
};

/**
 * Get single order details
 */
export const getOrderDetails = async (orderId: string) => {
  const session = await getServerAuthSession();

  if (!session?.user) {
    return { success: false, message: "Unauthorized" };
  }

  try {
    await connectToDatabase();

    const customerUser = session.user;

    // Normalize phone number - try both with and without +880 prefix
    const phoneVariants = customerUser.phone
      ? [
          customerUser.phone,
          customerUser.phone.startsWith("0")
            ? `+880${customerUser.phone.slice(1)}`
            : customerUser.phone,
          customerUser.phone.startsWith("+880")
            ? `0${customerUser.phone.slice(4)}`
            : customerUser.phone,
        ]
      : [];

    // Check if customer exists
    const customer = await CustomerModel.findOne({
      $or: [
        ...(phoneVariants.length > 0
          ? phoneVariants.map((phone) => ({ phone }))
          : []),
        ...(customerUser.email ? [{ email: customerUser.email }] : []),
      ],
    }).lean();

    if (!customer) {
      return { success: false, message: "Customer not found" };
    }

    // Fetch order with items
    const order = await OrderModel.findOne({
      _id: orderId,
      customer: (customer as any)._id,
    })
      .populate("customer")
      .lean();

    if (!order) {
      return { success: false, message: "Order not found" };
    }

    // Fetch order items
    const items = await OrderItemModel.find({ order_id: order._id })
      .populate("product_variant_id")
      .lean();

    return {
      success: true,
      data: {
        order: JSON.parse(JSON.stringify(order)),
        items: JSON.parse(JSON.stringify(items)),
      },
    };
  } catch (error: any) {
    console.error("Order details fetch error:", error);
    return {
      success: false,
      message: error?.message || "Failed to fetch order details",
    };
  }
};
