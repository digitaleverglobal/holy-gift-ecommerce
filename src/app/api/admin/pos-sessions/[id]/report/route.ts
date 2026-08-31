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
      return createSuccessResponse({ report: null });
    }

    // Connect to database
    await connectToDatabase();
    const { id } = await params;
    console.log(id, "<-id->");
    // Get POS session
    const posSession = await POSSessionModel.findById(id)
      .populate({ path: "opened_by", model: AdminModel, select: "name email" })
      .populate({ path: "closed_by", model: AdminModel, select: "name email" });

    if (!posSession) {
      throw new NotFoundError("POS session not found");
    }
    console.log(posSession, "<posSession>");
    // Verify user has access to this session
    if (posSession.opened_by._id.toString() !== session.user._id) {
      throw new AuthorizationError("Unauthorized to access this session");
    }

    // Get orders for this POS session
    const orders = await OrderModel.find({
      pos_id: id,
      order_type: "pos",
    }).select("_id grand_total");

    // Get order items for these orders
    const orderIds = orders.map((order) => order._id);
    const orderItems = await OrderItemModel.find({
      order_id: { $in: orderIds },
    })
      .populate({
        path: "product_variant_id",
        populate: {
          path: "product_id",
          select: "title",
        },
      })
      .select(
        "product_variant_id quantity unit_price grand_total return_quantity"
      )
      .lean(); // Add lean() for better type handling

    // Get return items (items with return_quantity > 0)
    const returnItems = orderItems.filter(
      (item) => (item.return_quantity || 0) > 0
    );

    // Calculate totals
    const totalSales = orderItems.reduce(
      (sum, item) => sum + item.grand_total,
      0
    );
    const totalReturns = returnItems.reduce((sum, item) => {
      const returnAmount = item.unit_price * (item.return_quantity || 0);
      return sum + returnAmount;
    }, 0);

    const reportData = {
      session: {
        _id: posSession._id,
        opening_cash: posSession.opening_cash,
        closing_cash: posSession.closing_cash,
        start_time: posSession.start_time,
        end_time: posSession.end_time,
        status: posSession.status,
        notes: posSession.notes,
        opened_by: posSession.opened_by,
        closed_by: posSession.closed_by,
      },
      orderItems: orderItems.map((item) => ({
        _id: item._id,
        product_name:
          (item.product_variant_id as any)?.product_id?.title ||
          "Unknown Product",
        quantity: item.quantity,
        unit_price: item.unit_price,
        grand_total: item.grand_total,
      })),
      returnItems: returnItems.map((item) => ({
        _id: item._id,
        product_name:
          (item.product_variant_id as any)?.product_id?.title ||
          "Unknown Product",
        return_quantity: item.return_quantity || 0,
        unit_price: item.unit_price,
        return_amount: item.unit_price * (item.return_quantity || 0),
      })),
      totals: {
        totalSales,
        totalReturns,
        netSales: totalSales - totalReturns,
        cashAfterSales: posSession.opening_cash + (totalSales - totalReturns),
      },
    };

    return createSuccessResponse({ report: reportData }, 200);
  } catch (error) {
    return handleApiError(error);
  }
}
