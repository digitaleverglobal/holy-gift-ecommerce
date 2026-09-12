// External API v1 owns this implementation independently of admin services.
// Display fallbacks only: never persist order addresses into customer profiles.
function latestOrderField(orders: any[] = [], field: string) {
  return orders.reduce((latest, order) => {
    if (!order[field]) return latest;
    return !latest ||
      new Date(order.createdAt).getTime() > new Date(latest.createdAt).getTime()
      ? order
      : latest;
  }, undefined)?.[field];
}

function orderedProducts(orders: any[] = []) {
  return orders.flatMap((order) => {
    const variants = new Map<string, any>(
      (order.variants || []).map((variant: any) => [
        String(variant._id),
        variant,
      ]),
    );
    const products = new Map<string, any>(
      (order.products || []).map((product: any) => [
        String(product._id),
        product,
      ]),
    );
    return (order.items || []).map((item: any) => {
      const variant = variants.get(String(item.product_variant_id));
      const product = products.get(String(variant?.product_id));
      return {
        product_variant_id: item.product_variant_id
          ? String(item.product_variant_id)
          : "",
        product_name:
          product?.title ||
          product?.name ||
          item.product_title_snapshot ||
          "External store item",
        sku: variant?.SKU || item.sku_snapshot || "",
        quantity: item.quantity ?? 0,
        unit_price: item.unit_price ?? 0,
        order_date: order.createdAt,
        order_status: order.order_status,
        formatted_date: order.createdAt
          ? new Date(order.createdAt).toLocaleDateString("en-BD")
          : "",
      };
    });
  });
}

export function formatCustomerAnalytics(customer: any) {
  return {
    customer_id: String(customer._id),
    customer_info: {
      name: customer.name || "Unknown",
      phone: customer.phone || "",
      alternative_phone: customer.alternative_phone,
      email: customer.email,
      address:
        customer.address ||
        latestOrderField(customer.orders, "shipping_address"),
      district:
        customer.district || latestOrderField(customer.orders, "district"),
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
    ordered_products: orderedProducts(customer.orders),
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
  };
}
