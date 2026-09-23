import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/database/db";
import { OrderModel, OrderItemModel, ProductVariantModel } from "@/database/models";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthenticationError, BadRequestError } from "@/lib/errors/custom-errors";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";

// Kept in sync with the "Completed/Delivered" count shown on the order
// details page (see /api/admin/order-management/[id]/route.ts).
const COMPLETED_ORDER_STATUSES = ["delivered", "completed"];

// GET - List a customer's completed/delivered orders, for the "Completed/Delivered"
// eye button on the Shipping Address section of order details.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthenticationError("Unauthorized");
    }

    const { id: customerId } = await params;

    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      throw new BadRequestError("Invalid customer ID");
    }

    await connectToDatabase();

    const orders = await OrderModel.find({
      customer: customerId,
      order_status: { $in: COMPLETED_ORDER_STATUSES },
    })
      .sort({ createdAt: -1 })
      .select("_id invoice_id order_status grand_total paid_amount due_amount createdAt")
      .lean();

    const orderIds = orders.map((order: any) => order._id);

    const orderItems = orderIds.length
      ? await OrderItemModel.find({ order_id: { $in: orderIds } })
          .populate({
            path: "product_variant_id",
            model: ProductVariantModel,
            populate: {
              path: "product_id",
              model: ProductModel,
            },
          })
          .lean()
      : [];

    const itemsByOrderId = new Map<string, { name: string; quantity: number }[]>();
    for (const item of orderItems as any[]) {
      const key = item.order_id.toString();
      const name =
        item.product_variant_id?.product_id?.title ||
        item.product_title_snapshot ||
        "Product";
      const list = itemsByOrderId.get(key) || [];
      list.push({ name, quantity: item.quantity });
      itemsByOrderId.set(key, list);
    }

    const data = orders.map((order: any) => ({
      id: order._id.toString(),
      invoiceId: order.invoice_id || order._id.toString(),
      orderStatus: order.order_status,
      createdAt: order.createdAt,
      items: itemsByOrderId.get(order._id.toString()) || [],
      grandTotal: order.grand_total || 0,
      paidAmount: order.paid_amount || 0,
      dueAmount: order.due_amount || 0,
    }));

    return createSuccessResponse(
      { total: data.length, orders: data },
      200,
      "Completed orders fetched successfully",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
