import { NextRequest, NextResponse } from "next/server";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { resolveStatus } from "@/features/admin/generalSettings/orderStatus/lib/orderStatusRegistry";

// Validation schema
const trackOrderSchema = z.object({
  searchValue: z.string().min(1, "Search value is required"),
  searchType: z.enum(["phone", "order_number"]).optional().default("phone"),
});

export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const validation = trackOrderSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid input data",
          errors: validation.error.issues,
        },
        { status: 400 },
      );
    }

    const { searchValue, searchType } = validation.data;
    let orders: any[] = [];

    if (searchType === "phone") {
      // Find customer by phone number first
      const customer = await CustomerModel.findOne({
        $or: [
          { phone: searchValue },
          { phone: searchValue.replace(/^\+88/, "") }, // Handle +88 prefix
          { phone: `+88${searchValue}` }, // Add +88 prefix if missing
        ],
      });

      if (!customer) {
        return NextResponse.json(
          {
            success: false,
            message: "No orders found for this phone number",
            data: [],
          },
          { status: 404 },
        );
      }

      // Find orders for this customer
      const localPhone = searchValue.replace(/^\+?88/, "");
      const internationalPhone = `+88${localPhone}`;
      // External guest orders have no Customer reference, so their immutable
      // customer snapshot participates in tracking lookup.
      orders = await OrderModel.find({
        $or: [
          ...(customer ? [{ customer: customer._id }] : []),
          { "customer_snapshot.phone": { $in: [searchValue, localPhone, internationalPhone] } },
        ],
        order_status: { $nin: ["cancelled"] }, // Exclude cancelled orders
      })
        .populate("customer", "name phone email")
        .populate({
          path: "items",
          populate: {
            path: "product_variant_id",
            populate: {
              path: "product_id",
              select: "title",
            },
            select: "SKU regular_price special_price product_id",
          },
        })
        .sort({ createdAt: -1 })
        .limit(10); // Limit to last 10 orders
    } else if (searchType === "order_number") {
      // Search by order reference number or invoice ID
      orders = await OrderModel.find({
        $or: [
          { reference_no: { $regex: searchValue, $options: "i" } },
          { invoice_id: { $regex: searchValue, $options: "i" } },
          { _id: searchValue.match(/^[0-9a-fA-F]{24}$/) ? searchValue : null },
        ].filter(Boolean),
      })
        .populate("customer", "name phone email")
        .populate({
          path: "items",
          populate: {
            path: "product_variant_id",
            populate: {
              path: "product_id",
              select: "title",
            },
            select: "SKU regular_price special_price product_id",
          },
        })
        .sort({ createdAt: -1 })
        .limit(5);
    }

    if (!orders || orders.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            searchType === "phone"
              ? "No orders found for this phone number"
              : "No orders found for this order number",
          data: [],
        },
        { status: 404 },
      );
    }

    // Transform orders for frontend
    const statusConfigs = new Map(
      await Promise.all(
        [...new Set(orders.map((order) => String(order.order_status)))].map(
          async (slug) => [slug, await resolveStatus(slug)] as const,
        ),
      ),
    );

    const transformedOrders = orders.map((order) => ({
      _id: order._id.toString(),
      reference_no: order.reference_no,
      invoice_id: order.invoice_id,
      order_status: order.order_status,
      order_status_label:
        statusConfigs.get(String(order.order_status))?.label ??
        String(order.order_status),
      payment_status: order.payment_status,
      grand_total: order.grand_total,
      shipping_address: order.shipping_address,
      district: order.district,
      created_at: order.createdAt,
      updated_at: order.updatedAt,
      delivered_at: order.delivered_at,
      completed_at: order.completed_at,
      cancelled_at: order.cancelled_at,
      courier: order.courier,
      courier_inv_id: order.courier_inv_id,
      courier_status: order.courier_status,
      steadfast_consignment_id: order.steadfast_consignment_id,
      steadfast_tracking_code: order.steadfast_tracking_code,
      steadfast_tracking_link: order.steadfast_tracking_link,
      steadfast_status: order.steadfast_status,
      customer: {
        name: order.customer?.name || order.customer_snapshot?.name || "N/A",
        phone: order.customer?.phone || order.customer_snapshot?.phone || "N/A",
        email: order.customer?.email || order.customer_snapshot?.email || "N/A",
      },
      items: order.items || [],
      items_count: order.items?.length || 0,
    }));

    return NextResponse.json({
      success: true,
      message: `Found ${transformedOrders.length} order(s)`,
      data: transformedOrders,
    });
  } catch (error: any) {
    console.error("Track order API error:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
        error:
          process.env.NODE_ENV === "development" ? error?.message : undefined,
      },
      { status: 500 },
    );
  }
}
