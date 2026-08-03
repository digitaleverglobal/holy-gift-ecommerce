import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  OrderModel,
  OrderItemModel,
} from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      const url = new URL(request.url);
      const page = Math.max(1, Number(url.searchParams.get("page") || 1));
      const limit = Math.min(
        100,
        Math.max(1, Number(url.searchParams.get("limit") || 10)),
      );

      return createSuccessResponse({
        data: [],
        total: 0,
        page,
        limit,
        statusSummary: {},
      });
    }

    await connectToDatabase();

    const url = new URL(request.url);
    const phone = (url.searchParams.get("phone") || "").trim();
    const page = Math.max(1, Number(url.searchParams.get("page") || 1));
    const limit = Math.min(
      100,
      Math.max(1, Number(url.searchParams.get("limit") || 10)),
    );

    if (!phone) {
      return createSuccessResponse({
        data: [],
        total: 0,
        page,
        limit,
      });
    }

    // Find customer(s) matching the phone number
    // Support both with and without country code
    const phoneRegex = phone.replace(/^\+/, "");
    const customers = await CustomerModel.find({
      phone: { $regex: phoneRegex, $options: "i" },
    })
      .select("_id")
      .lean();

    if (customers.length === 0) {
      return createSuccessResponse({
        data: [],
        total: 0,
        page,
        limit,
      });
    }

    const customerIds = customers.map((c: any) => c._id);

    const filter = { customer: { $in: customerIds } };
    const skip = (page - 1) * limit;

    const [orders, total, statusCounts] = await Promise.all([
      OrderModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate({
          path: "customer",
          model: CustomerModel,
          select:
            "name phone email completed_orders cancelled_orders total_completed_order total_order",
        })
        .populate({
          path: "assigned_to",
          model: AdminModel,
          select: "name email",
        })
        .populate({
          path: "items",
          model: OrderItemModel,
          populate: {
            path: "product_variant_id",
            select:
              "name SKU special_price regular_price stock image_url product_id",
            populate: {
              path: "product_id",
              select: "title slug regular_price special_price images",
            },
          },
        })
        .lean(),
      OrderModel.countDocuments(filter),
      OrderModel.aggregate([
        { $match: filter },
        { $group: { _id: "$order_status", count: { $sum: 1 } } },
      ]),
    ]);

    const statusSummary: Record<string, number> = {};
    for (const item of statusCounts) {
      statusSummary[item._id] = item.count;
    }

    return createSuccessResponse({
      data: orders,
      total,
      page,
      limit,
      statusSummary,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
