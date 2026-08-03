import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  ProductModel,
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
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Validation schema for query parameters
const productReportQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  sort: z.string().default("available_stock"),
  order: z.enum(["asc", "desc"]).default("desc"),
  search: z.string().optional(),
  category: z.string().optional(),
  brand: z.string().optional(),
  stock_status: z
    .enum(["all", "in_stock", "low_stock", "out_of_stock", "negative"])
    .default("all"),
});

export async function GET(request: NextRequest) {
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

    // Parse and validate query parameters
    const url = new URL(request.url);
    const queryParams = Object.fromEntries(url.searchParams.entries());
    const validatedParams = productReportQuerySchema.parse(queryParams);

    const { page, limit, sort, order, search, category, brand, stock_status } =
      validatedParams;

    // Build product filter
    const productFilter: any = {};

    if (search) {
      productFilter.$or = [
        { title: { $regex: search, $options: "i" } },
        { slug: { $regex: search, $options: "i" } },
      ];
    }

    if (category) {
      productFilter.category_id = category;
    }

    if (brand) {
      productFilter.brand = brand;
    }

    // Get all products matching filter
    const products = await ProductModel.find(productFilter)
      .select("_id title")
      .lean();

    const productIds = products.length > 0 ? products.map((p) => p._id) : [];

    // Get all product variants with aggregation for sales data
    const variantsPipeline: any[] = [
      {
        $match: {
          ...(productIds.length > 0 ? { product_id: { $in: productIds } } : {}),
          // Remove variant_type filter to get all variants (base and variant)
        },
      },
      {
        $lookup: {
          from: "products",
          localField: "product_id",
          foreignField: "_id",
          as: "product",
        },
      },
      {
        $unwind: "$product",
      },
      {
        $lookup: {
          from: "orderitems",
          localField: "_id",
          foreignField: "product_variant_id",
          as: "order_items",
        },
      },
      {
        $lookup: {
          from: "variantattributes",
          localField: "_id",
          foreignField: "variant_id",
          as: "variant_attributes",
        },
      },
      {
        $lookup: {
          from: "attributeitems",
          localField: "variant_attributes.attribute_item_id",
          foreignField: "_id",
          as: "attribute_items",
        },
      },
      {
        $addFields: {
          sale_price: {
            $ifNull: ["$special_price", "$regular_price"],
          },
          available_stock_value: {
            $multiply: ["$stock", "$unit_price"],
          },
          available_stock_sale_value: {
            $multiply: [
              "$stock",
              { $ifNull: ["$special_price", "$regular_price"] },
            ],
          },
        },
      },
      {
        $project: {
          _id: 1,
          product_id: "$product._id",
          product_title: "$product.title",
          SKU: 1,
          product_unit: 1,
          variant_type: 1,
          variant_name: 1,
          available_stock: "$stock",
          available_stock_value: 1,
          available_stock_sale_value: 1,
          unit_price: 1,
          regular_price: 1,
          special_price: 1,
          sale_price: 1,
          order_items: 1,
          variant_attributes: {
            $cond: {
              if: { $gt: [{ $size: "$attribute_items" }, 0] },
              then: "$attribute_items.item_name",
              else: [],
            },
          },
        },
      },
    ];

    const variants = await ProductVariantModel.aggregate(variantsPipeline);

    // Debug: Log first variant to see structure
    if (variants.length > 0) {
      console.log("Sample variant data:", JSON.stringify(variants[0], null, 2));
    }

    // Calculate sold quantities for each variant
    const enrichedVariants = await Promise.all(
      variants.map(async (variant) => {
        // Get order IDs from order items
        const orderIds = variant.order_items.map((item: any) => item.order_id);

        // Get valid orders (not cancelled)
        const validOrders = await OrderModel.find({
          _id: { $in: orderIds },
          order_status: {
            $nin: ["cancelled", "returned", "partially_returned"],
          },
        })
          .select("_id order_status")
          .lean();

        const validOrderIds = validOrders.map((o) => o._id.toString());

        // Get pending return/damage orders
        const pendingReturnOrders = await OrderModel.find({
          _id: { $in: orderIds },
          order_status: { $in: ["pending_return", "damaged"] },
        })
          .select("_id")
          .lean();

        const pendingReturnOrderIds = pendingReturnOrders.map((o) =>
          o._id.toString()
        );

        // Calculate total sold quantity and amount from valid orders
        const soldData = variant.order_items.reduce(
          (acc: any, item: any) => {
            if (validOrderIds.includes(item.order_id.toString())) {
              acc.quantity += item.quantity;
              acc.amount += item.grand_total;
            }
            return acc;
          },
          { quantity: 0, amount: 0 }
        );

        // Calculate pending return/damage quantity
        const pendingReturnData = variant.order_items.reduce(
          (acc: number, item: any) => {
            if (pendingReturnOrderIds.includes(item.order_id.toString())) {
              acc += item.quantity;
            }
            return acc;
          },
          0
        );

        // Get purchase data
        const purchaseItems = await PurchaseItemModel.find({
          product_variant_id: variant._id,
        })
          .select("purchase_unit unit_cost subtotal")
          .lean();

        const purchaseData = purchaseItems.reduce(
          (acc: any, item: any) => {
            acc.quantity += item.purchase_unit;
            acc.amount += item.subtotal;
            return acc;
          },
          { quantity: 0, amount: 0 }
        );

        // Get stock adjustment data
        const adjustmentItems = await StockAdjustmentItemModel.find({
          product_variant_id: variant._id,
        })
          .select("adjustment_type adjustment_quantity")
          .lean();

        const adjustmentData = adjustmentItems.reduce(
          (acc: number, item: any) => {
            if (item.adjustment_type === "increase") {
              acc += item.adjustment_quantity;
            } else {
              acc -= item.adjustment_quantity;
            }
            return acc;
          },
          0
        );

        return {
          _id: variant._id.toString(),
          product_id: variant.product_id.toString(),
          product_title: variant.product_title,
          SKU: variant.SKU,
          product_unit: variant.product_unit,
          variant_type: variant.variant_type,
          variant_name: variant.variant_name,
          variant_attributes: variant.variant_attributes,
          available_stock: variant.available_stock,
          available_stock_value:
            Math.round(variant.available_stock_value * 100) / 100,
          available_stock_sale_value:
            Math.round(variant.available_stock_sale_value * 100) / 100,
          total_purchased_quantity: purchaseData.quantity,
          total_purchase_amount: Math.round(purchaseData.amount * 100) / 100,
          adjustment_quantity: adjustmentData,
          pending_return_damage: pendingReturnData,
          total_sold_quantity: soldData.quantity,
          total_sold_amount: Math.round(soldData.amount * 100) / 100,
          unit_price: variant.unit_price,
          regular_price: variant.regular_price,
          special_price: variant.special_price,
          sale_price: variant.sale_price,
        };
      })
    );

    // Apply stock status filter
    let filteredVariants = enrichedVariants;
    if (stock_status !== "all") {
      filteredVariants = enrichedVariants.filter((variant) => {
        switch (stock_status) {
          case "in_stock":
            return variant.available_stock > 10;
          case "low_stock":
            return variant.available_stock > 0 && variant.available_stock <= 10;
          case "out_of_stock":
            return variant.available_stock === 0;
          case "negative":
            return variant.available_stock < 0;
          default:
            return true;
        }
      });
    }

    // Sort the data
    filteredVariants.sort((a: any, b: any) => {
      let aValue, bValue;

      switch (sort) {
        case "product_title":
          aValue = a.product_title.toLowerCase();
          bValue = b.product_title.toLowerCase();
          break;
        case "available_stock":
          aValue = a.available_stock;
          bValue = b.available_stock;
          break;
        case "available_stock_value":
          aValue = a.available_stock_value;
          bValue = b.available_stock_value;
          break;
        case "total_sold_quantity":
          aValue = a.total_sold_quantity;
          bValue = b.total_sold_quantity;
          break;
        case "total_sold_amount":
          aValue = a.total_sold_amount;
          bValue = b.total_sold_amount;
          break;
        default:
          aValue = a.available_stock;
          bValue = b.available_stock;
      }

      if (order === "asc") {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });

    // Calculate summary
    const summary = filteredVariants.reduce(
      (acc, variant) => {
        acc.total_products += 1;
        acc.total_stock_value += variant.available_stock_value;
        acc.total_stock_sale_value += variant.available_stock_sale_value;
        acc.total_purchased_amount += variant.total_purchase_amount;
        acc.total_sold_amount += variant.total_sold_amount;
        return acc;
      },
      {
        total_products: 0,
        total_stock_value: 0,
        total_stock_sale_value: 0,
        total_purchased_amount: 0,
        total_sold_amount: 0,
      }
    );

    // Pagination
    const total = filteredVariants.length;
    const totalPages = Math.ceil(total / limit);
    const offset = (page - 1) * limit;
    const paginatedData = filteredVariants.slice(offset, offset + limit);

    const pagination = {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
    };

    return createSuccessResponse({
      products: paginatedData,
      pagination,
      summary: {
        ...summary,
        total_stock_value: Math.round(summary.total_stock_value * 100) / 100,
        total_stock_sale_value:
          Math.round(summary.total_stock_sale_value * 100) / 100,
        total_purchased_amount:
          Math.round(summary.total_purchased_amount * 100) / 100,
        total_sold_amount: Math.round(summary.total_sold_amount * 100) / 100,
      },
    });
  } catch (error) {
    console.error("Error fetching products report:", error);
    return handleApiError(error);
  }
}
