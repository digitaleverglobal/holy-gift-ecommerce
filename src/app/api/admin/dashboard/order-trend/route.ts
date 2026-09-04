import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  subDays,
  startOfDay,
  endOfDay,
  format,
  eachDayOfInterval,
} from "date-fns";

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

      const daysInRange = eachDayOfInterval({
        start: startOfDay(dateFrom),
        end: endOfDay(dateTo),
      });

      const emptyTrendData = daysInRange.map((day) => ({
        date: format(day, "yyyy-MM-dd"),
        count: 0,
      }));

      return NextResponse.json({
        success: true,
        data: {
          trendData: emptyTrendData,
          totalOrders: 0,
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

    // Get all days in the date range
    const daysInRange = eachDayOfInterval({
      start: adjustedDateFrom,
      end: adjustedDateTo,
    });

    // Aggregate orders by date
    const orderCountsByDate = await OrderModel.aggregate([
      {
        $match: {
          createdAt: {
            $gte: adjustedDateFrom,
            $lte: adjustedDateTo,
          },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt",
            },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { _id: 1 },
      },
    ]);

    // Convert aggregation results to a map for easy lookup
    const orderCountsMap = new Map(
      orderCountsByDate.map((item: any) => [item._id, item.count])
    );

    // Create trend data with all days (including zero counts)
    const trendData = daysInRange.map((day) => {
      const dateStr = format(day, "yyyy-MM-dd");
      return {
        date: dateStr,
        count: orderCountsMap.get(dateStr) || 0,
      };
    });

    // Calculate total orders in the period
    const totalOrders = trendData.reduce(
      (sum: number, day) => sum + day.count,
      0
    );

    const response = {
      success: true,
      data: {
        trendData,
        totalOrders,
        period: {
          start: format(adjustedDateFrom, "yyyy-MM-dd"),
          end: format(adjustedDateTo, "yyyy-MM-dd"),
        },
      },
    };

    return NextResponse.json(response);
  } catch (error: any) {
    console.error("Order trend API error:", error);
    return NextResponse.json(
      {
        success: false,
        message: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
