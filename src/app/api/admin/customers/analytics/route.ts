import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  customerAnalyticsQuerySchema,
  queryCustomerAnalytics,
} from "@/features/admin/customers/server/customerAnalytics";

export async function GET(request: NextRequest) {
  try {
    if (!(await getServerAuthSession())?.user)
      throw new AuthorizationError("Unauthorized");
    await connectToDatabase();
    const query = customerAnalyticsQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams),
    );
    const [result] = await queryCustomerAnalytics(query);
    const total = result?.metadata?.[0]?.total ?? 0;
    const customers = (result?.data ?? []).map((customer: any) => ({
      customer_id: String(customer._id),
      customer_info: {
        name: customer.name || "Unknown",
        phone: customer.phone || "",
        alternative_phone: customer.alternative_phone,
        email: customer.email,
        address: customer.address,
        district: customer.district,
      },
      orders: {
        total: customer.total_orders,
        completed: customer.delivered_orders,
        cancelled: customer.cancelled_orders,
        returned: customer.returned_orders,
        courier_total: customer.total_courier_orders,
        successful_deliveries: customer.successful_deliveries,
        failed_deliveries: customer.failed_deliveries,
        success_rate:
          customer.courier_success_rate == null
            ? "N/A"
            : `${customer.courier_success_rate.toFixed(1)}%`,
        success_rate_text: customer.total_courier_orders
          ? `${customer.successful_deliveries}/${customer.total_courier_orders} courier deliveries`
          : "No eligible courier orders",
      },
      ordered_products: (customer.orders || []).flatMap((order: any) =>
        (order.products || []).map((product: any) => ({
          product_variant_id: String(product._id),
          product_name: product.title || product.name || "Deleted product",
          sku: "",
          quantity: 1,
          unit_price: 0,
          order_date: order.createdAt,
          order_status: order.order_status,
          formatted_date: order.createdAt
            ? new Date(order.createdAt).toLocaleDateString("en-BD")
            : "",
        })),
      ),
      tags: customer.customer_tags || [],
      notes: customer.notes,
      status: customer.status,
      joined: customer.joined || customer.createdAt,
      first_order_date: customer.first_order_date,
      last_order_date: customer.last_order_date,
      total_order_amount: customer.total_order_amount,
      average_order_value: customer.average_order_value,
      status_counts: customer.status_counts || {},
      created_at: customer.createdAt,
      updated_at: customer.updatedAt,
    }));
    return createSuccessResponse({
      customers,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
        hasNext: query.page * query.limit < total,
        hasPrev: query.page > 1,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
