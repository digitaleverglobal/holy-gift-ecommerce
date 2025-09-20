import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";

interface RouteParams {
  params: { orderId: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Find the order with items
    const order = await OrderModel.findById(params.orderId)
      .populate({
        path: "customer",
        model: CustomerModel,
        select: "name phone district address",
      })
      .lean();

    if (!order) {
      throw new NotFoundError("Order not found");
    }

    // Get order items with product details
    const orderItems = await OrderItemModel.find({ order_id: params.orderId })
      .populate({
        path: "product_variant_id",
        populate: {
          path: "product_id",
          select: "title",
        },
      })
      .lean();

    return createSuccessResponse({
      order: {
        ...order,
        items: orderItems,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
