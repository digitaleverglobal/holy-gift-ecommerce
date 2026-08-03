import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  ProductVariantModel,
  OrderItemModel,
  OrderModel,
  PurchaseItemModel,
  StockAdjustmentItemModel,
  ensureModelsRegistered,
} from "@/database/models";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import { z } from "zod";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Validation schema for query parameters
const productDetailQuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectToDatabase();
    await ensureModelsRegistered();

    // Get current user session
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      return createSuccessResponse(null, 401, "Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const { id: variantId } = await params;

    // Validate variant ID
    if (!mongoose.Types.ObjectId.isValid(variantId)) {
      return createSuccessResponse(null, 400, "Invalid variant ID");
    }

    // Parse and validate query parameters
    const url = new URL(request.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const validatedParams = productDetailQuerySchema.parse(queryParams);
    const { startDate, endDate } = validatedParams;

    // Get product variant with product details
    const variant: any = await ProductVariantModel.findById(variantId)
      .populate("product_id", "title")
      .lean();

    if (!variant) {
      return createSuccessResponse(null, 404, "Product variant not found");
    }

    // Build date filter
    const dateFilter: any = {};
    if (startDate || endDate) {
      if (startDate) {
        dateFilter.$gte = new Date(startDate);
      }
      if (endDate) {
        const endOfDay = new Date(endDate);
        endOfDay.setHours(23, 59, 59, 999);
        dateFilter.$lte = endOfDay;
      }
    }

    // Get all order items for this variant
    const orderItemsQuery: any = { product_variant_id: variantId };
    const orderItems = await OrderItemModel.find(orderItemsQuery)
      .select("order_id quantity grand_total")
      .lean();

    const orderIds = orderItems.map((item) => item.order_id);

    // Get orders with status breakdown
    const ordersQuery: any = { _id: { $in: orderIds } };
    if (Object.keys(dateFilter).length > 0) {
      ordersQuery.createdAt = dateFilter;
    }

    const orders = await OrderModel.find(ordersQuery)
      .select("_id order_status")
      .lean();

    const orderStatusMap = new Map(
      orders.map((order) => [order._id.toString(), order.order_status])
    );

    // Calculate sales by status
    const salesReport = {
      pending: { quantity: 0, amount: 0 },
      confirmed: { quantity: 0, amount: 0 },
      processing: { quantity: 0, amount: 0 },
      hold: { quantity: 0, amount: 0 },
      in_courier: { quantity: 0, amount: 0 },
      pending_return: { quantity: 0, amount: 0 },
      delivered: { quantity: 0, amount: 0 },
      completed: { quantity: 0, amount: 0 },
      returned: { quantity: 0, amount: 0 },
      cancelled: { quantity: 0, amount: 0 },
      damaged: { quantity: 0, amount: 0 },
      total: { quantity: 0, amount: 0 },
    };

    let pendingReturnDamageCount = 0;

    orderItems.forEach((item) => {
      const status = orderStatusMap.get(item.order_id.toString());
      if (!status) return;

      const quantity = item.quantity;
      const amount = item.grand_total;

      // Map order status to report status
      const reportStatus = status.toLowerCase().replace(/_/g, "_");

      if (reportStatus === "pending") {
        salesReport.pending.quantity += quantity;
        salesReport.pending.amount += amount;
      } else if (reportStatus === "confirmed") {
        salesReport.confirmed.quantity += quantity;
        salesReport.confirmed.amount += amount;
      } else if (reportStatus === "processing") {
        salesReport.processing.quantity += quantity;
        salesReport.processing.amount += amount;
      } else if (reportStatus === "hold") {
        salesReport.hold.quantity += quantity;
        salesReport.hold.amount += amount;
      } else if (reportStatus === "in_courier") {
        salesReport.in_courier.quantity += quantity;
        salesReport.in_courier.amount += amount;
      } else if (reportStatus === "pending_return") {
        salesReport.pending_return.quantity += quantity;
        salesReport.pending_return.amount += amount;
        pendingReturnDamageCount += quantity;
      } else if (reportStatus === "delivered") {
        salesReport.delivered.quantity += quantity;
        salesReport.delivered.amount += amount;
      } else if (reportStatus === "completed") {
        salesReport.completed.quantity += quantity;
        salesReport.completed.amount += amount;
      } else if (
        reportStatus === "returned" ||
        reportStatus === "partially_returned"
      ) {
        salesReport.returned.quantity += quantity;
        salesReport.returned.amount += amount;
      } else if (reportStatus === "cancelled") {
        salesReport.cancelled.quantity += quantity;
        salesReport.cancelled.amount += amount;
      } else if (reportStatus === "damaged") {
        salesReport.damaged.quantity += quantity;
        salesReport.damaged.amount += amount;
        pendingReturnDamageCount += quantity;
      }

      // Add to total (exclude cancelled and returned)
      if (!["cancelled", "returned", "partially_returned"].includes(status)) {
        salesReport.total.quantity += quantity;
        salesReport.total.amount += amount;
      }
    });

    // Round all amounts
    Object.keys(salesReport).forEach((key) => {
      salesReport[key as keyof typeof salesReport].amount =
        Math.round(salesReport[key as keyof typeof salesReport].amount * 100) /
        100;
    });

    // Get purchase data
    const purchaseItems = await PurchaseItemModel.find({
      product_variant_id: variantId,
    })
      .select("purchase_unit subtotal")
      .lean();

    const purchaseReport = purchaseItems.reduce(
      (acc: any, item: any) => {
        acc.total_purchased_quantity += item.purchase_unit;
        acc.total_purchase_amount += item.subtotal;
        return acc;
      },
      { total_purchased_quantity: 0, total_purchase_amount: 0 }
    );

    purchaseReport.total_purchase_amount =
      Math.round(purchaseReport.total_purchase_amount * 100) / 100;

    // Get stock adjustment data
    const adjustmentItems = await StockAdjustmentItemModel.find({
      product_variant_id: variantId,
    })
      .select("adjustment_type adjustment_quantity")
      .lean();

    const adjustmentReport = adjustmentItems.reduce(
      (acc: any, item: any) => {
        if (item.adjustment_type === "increase") {
          acc.stock_added += item.adjustment_quantity;
        } else {
          acc.stock_subtracted += item.adjustment_quantity;
        }
        return acc;
      },
      { stock_added: 0, stock_subtracted: 0, net_adjustment: 0 }
    );

    adjustmentReport.net_adjustment =
      adjustmentReport.stock_added - adjustmentReport.stock_subtracted;

    // Calculate product details
    const salePrice = variant.special_price || variant.regular_price;
    const availableStockValue = variant.stock * variant.unit_price;
    const availableStockSaleValue = variant.stock * salePrice;

    const product = {
      _id: variant._id.toString(),
      title: (variant.product_id as any)?.title || "Unknown Product",
      SKU: variant.SKU,
      product_unit: variant.product_unit,
      available_stock: variant.stock,
      unit_price: variant.unit_price,
      sale_price: salePrice,
      available_stock_value: Math.round(availableStockValue * 100) / 100,
      available_stock_sale_value:
        Math.round(availableStockSaleValue * 100) / 100,
    };

    // Calculate summary
    const totalSoldQuantity = salesReport.total.quantity;
    const totalSoldAmount = salesReport.total.amount;
    const totalPurchaseAmount = totalSoldQuantity * variant.unit_price;
    const profitLoss = totalSoldAmount - totalPurchaseAmount;
    const conversionPercentage =
      totalSoldQuantity > 0
        ? Math.round((totalSoldQuantity / totalSoldQuantity) * 100 * 100) / 100
        : 0;

    const summary = {
      total_sold_quantity: totalSoldQuantity,
      total_sold_amount: totalSoldAmount,
      conversion_percentage: 100, // Always 100% for sold items
      profit_loss: Math.round(profitLoss * 100) / 100,
      pending_return_damage: pendingReturnDamageCount,
    };

    return createSuccessResponse({
      product,
      purchase_report: purchaseReport,
      adjustment_report: adjustmentReport,
      sales_report: salesReport,
      summary,
    });
  } catch (error) {
    console.error("Error fetching product detail report:", error);
    return handleApiError(error);
  }
}
