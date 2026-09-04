import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { subDays, startOfDay, endOfDay, format } from "date-fns";

export async function GET(req: NextRequest) {
  try {
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      const { searchParams } = new URL(req.url);
      const dateFromParam = searchParams.get("dateFrom");
      const dateToParam = searchParams.get("dateTo");

      let dateFrom: Date;
      let dateTo: Date;

      if (dateFromParam && dateToParam) {
        dateFrom = new Date(dateFromParam);
        dateTo = new Date(dateToParam);
      } else {
        dateTo = endOfDay(new Date());
        dateFrom = startOfDay(subDays(dateTo, 30));
      }

      return NextResponse.json({
        success: true,
        data: {
          products: [],
          totalAmount: 0,
          totalUnits: 0,
          period: {
            start: format(startOfDay(dateFrom), "yyyy-MM-dd"),
            end: format(endOfDay(dateTo), "yyyy-MM-dd"),
          },
        },
      });
    }

    await connectToDatabase();

    // Get date parameters from URL
    const { searchParams } = new URL(req.url);
    const dateFromParam = searchParams.get("dateFrom");
    const dateToParam = searchParams.get("dateTo");

    // Default to last 30 days if no dates provided
    let dateFrom: Date;
    let dateTo: Date;

    if (dateFromParam && dateToParam) {
      dateFrom = new Date(dateFromParam);
      dateTo = new Date(dateToParam);
    } else {
      dateTo = endOfDay(new Date());
      dateFrom = startOfDay(subDays(dateTo, 30));
    }

    // Ensure dateTo includes end of day
    const adjustedDateTo = endOfDay(dateTo);
    const adjustedDateFrom = startOfDay(dateFrom);

    console.log("📊 Top Products Query:", {
      dateFrom: adjustedDateFrom,
      dateTo: adjustedDateTo,
      statuses: ["completed", "delivered", "hand_delivery_completed"],
    });

    // Aggregate top products from order items with populated product data
    const topProducts = await OrderModel.aggregate([
      {
        $match: {
          createdAt: {
            $gte: adjustedDateFrom,
            $lte: adjustedDateTo,
          },
          order_status: {
            $in: ["completed", "delivered", "hand_delivery_completed"],
          }, // Include all completed order types
        },
      },
      {
        $lookup: {
          from: "orderitems",
          localField: "_id",
          foreignField: "order_id",
          as: "items",
        },
      },
      {
        $unwind: "$items",
      },
      {
        $lookup: {
          from: "productvariants",
          localField: "items.product_variant_id",
          foreignField: "_id",
          as: "variant",
        },
      },
      {
        $unwind: "$variant",
      },
      {
        $lookup: {
          from: "products",
          localField: "variant.product_id",
          foreignField: "_id",
          as: "product",
        },
      },
      {
        $unwind: "$product",
      },
      {
        $group: {
          _id: "$product._id",
          productName: { $first: "$product.name" },
          productTitle: { $first: "$product.title" },
          productImage: { $first: "$product.images" },
          productSlug: { $first: "$product.slug" },
          totalUnits: { $sum: "$items.quantity" },
          totalAmount: { $sum: "$items.grand_total" },
          orderCount: { $sum: 1 },
        },
      },
      {
        $sort: { totalAmount: -1 },
      },
      {
        $limit: 7,
      },
    ]);

    console.log("📦 Top Products Result:", {
      count: topProducts.length,
      products: topProducts.map((p) => ({
        name: p.productName || p.productTitle,
        units: p.totalUnits,
        amount: p.totalAmount,
      })),
    });

    // Format the response data
    const formattedProducts = topProducts.map((product: any) => ({
      id: product._id.toString(),
      name: product.productName || product.productTitle || "Unknown Product",
      image: product.productImage || "/placeholder.jpg",
      slug: product.productSlug,
      totalUnits: product.totalUnits,
      totalAmount: product.totalAmount,
      orderCount: product.orderCount,
    }));

    // Calculate totals
    const totalAmount = formattedProducts.reduce(
      (sum, product) => sum + product.totalAmount,
      0
    );
    const totalUnits = formattedProducts.reduce(
      (sum, product) => sum + product.totalUnits,
      0
    );

    const response = {
      success: true,
      data: {
        products: formattedProducts,
        totalAmount,
        totalUnits,
        period: {
          start: format(adjustedDateFrom, "yyyy-MM-dd"),
          end: format(adjustedDateTo, "yyyy-MM-dd"),
        },
      },
    };

    return NextResponse.json(response);
  } catch (error: any) {
    console.error("Top products API error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
