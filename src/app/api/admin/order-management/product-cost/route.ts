import type { NextRequest } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/database/models";
import { getServerAuthSession } from "@/lib/authOptions";
import { hasPermission } from "@/lib/permissions/server";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { MAX_ORDER_PAGE_SIZE } from "@/features/admin/order-management/orders/utils/chunkedOrders";
import type { OrderProductCost } from "@/features/admin/order-management/orders/utils/productCost";

const productCostSchema = z.object({
  order_ids: z
    .array(z.string().regex(/^[a-f0-9]{24}$/i, "Invalid order ID"))
    .min(1)
    .max(MAX_ORDER_PAGE_SIZE),
});

/**
 * Product cost per order for the order export: quantity × the variant's cost
 * (unit_price) over every item. Kept out of the order list so purchase costs
 * only reach staff allowed to export orders and see purchase costs.
 * Uses the variant's current cost; order items do not record it at sale time.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    const canExport = await hasPermission(PERMISSIONS.ORDER.EXPORT_ORDER_DATA);
    const canSeeCost = await hasPermission(PERMISSIONS.PURCHASE.CREATE_VIEW);
    if (!canExport || !canSeeCost) {
      throw new AuthorizationError(
        "You do not have permission to export product cost",
      );
    }
    if (await isSafeModeActive()) return createSuccessResponse({});

    await connectToDatabase();
    const { order_ids } = await validateRequestBody(req, productCostSchema);
    const orderIds = order_ids.map((id) => new mongoose.Types.ObjectId(id));

    const rows = await OrderModel.db
      .collection("orderitems")
      .aggregate<{ _id: mongoose.Types.ObjectId } & OrderProductCost>([
        { $match: { order_id: { $in: orderIds } } },
        {
          $lookup: {
            from: "productvariants",
            localField: "product_variant_id",
            foreignField: "_id",
            as: "variant",
            pipeline: [{ $project: { unit_price: 1 } }],
          },
        },
        {
          $set: {
            unitCost: { $arrayElemAt: ["$variant.unit_price", 0] },
          },
        },
        {
          $group: {
            _id: "$order_id",
            cost: {
              $sum: {
                $cond: [
                  { $isNumber: "$unitCost" },
                  { $multiply: [{ $ifNull: ["$quantity", 0] }, "$unitCost"] },
                  0,
                ],
              },
            },
            itemsWithoutCost: {
              $sum: { $cond: [{ $isNumber: "$unitCost" }, 0, 1] },
            },
          },
        },
      ])
      .toArray();

    const costs: Record<string, OrderProductCost> = {};
    for (const row of rows) {
      costs[row._id.toString()] = {
        cost: Math.round(row.cost * 100) / 100,
        itemsWithoutCost: row.itemsWithoutCost,
      };
    }

    return createSuccessResponse(costs, StatusCodes.OK);
  } catch (error) {
    return handleApiError(error);
  }
}
