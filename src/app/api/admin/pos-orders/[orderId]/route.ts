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
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database
    await connectToDatabase();
    const invoice_id = await params.orderId;
    // Find the order with items
    const order = await OrderModel.findOne({
      invoice_id: invoice_id,
    })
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
    const orderItems = await OrderItemModel.find({ order_id: order._id })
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
