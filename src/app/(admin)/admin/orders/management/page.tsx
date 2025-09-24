import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getServerAuthSession } from "@/lib/authOptions";
import { redirect } from "next/navigation";
import { connectToDatabase } from "@/database/db";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import { OrderManagementPage } from "@/features/admin/orders/components/OrderManagementPage";
import {
  orderManagementFiltersSchema,
  type OrderManagementApiResponse,
} from "@/features/admin/orders/types/order-management";
import {
  buildBasicOrdersPipeline,
  getTabCounts,
  getFilterOptions,
  transformOrderData,
  parseSearchParams,
} from "@/features/admin/orders/utils/order-management-utils";

/**
 * Order Management Server Component
 *
 * This server component handles the initial data loading for the order management
 * interface. It performs authentication, data fetching, and provides initial
 * data to the client-side components.
 *
 * Features:
 * - Server-side authentication
 * - Initial data loading with filters from URL params
 * - Error handling and loading states
 * - Dynamic route configuration for real-time updates
 */

export const dynamic = "force-dynamic";

interface SearchParams {
  [key: string]: string | string[] | undefined;
}

async function getOrderManagementData(
  searchParams: SearchParams
): Promise<OrderManagementApiResponse["data"]> {
  await connectToDatabase();

  // Parse and validate search parameters
  const queryParams = parseSearchParams(searchParams);
  const filters = orderManagementFiltersSchema.parse(queryParams);

  // Build MongoDB aggregation pipeline
  const pipeline = buildBasicOrdersPipeline(filters);

  // Execute main query with pagination
  const skip = ((filters.page || 1) - 1) * (filters.limit || 20);
  const limit = filters.limit || 20;

  const [orders, totalCount] = await Promise.all([
    OrderModel.aggregate([
      ...pipeline,
      { $skip: skip } as any,
      { $limit: limit } as any,
    ]),
    OrderModel.aggregate([...pipeline, { $count: "total" } as any]),
  ]);

  const totalItems = totalCount[0]?.total || 0;
  const totalPages = Math.ceil(totalItems / limit);
  const currentPage = filters.page || 1;

  // Get tab counts and filter options
  const [tabCounts, filterOptions] = await Promise.all([
    getTabCounts(filters),
    getFilterOptions(),
  ]);

  // Transform order data
  const transformedOrders = transformOrderData(orders);

  return {
    orders: transformedOrders,
    pagination: {
      currentPage,
      totalPages,
      totalItems,
      itemsPerPage: limit,
      hasNextPage: currentPage < totalPages,
      hasPrevPage: currentPage > 1,
    },
    tabCounts,
    filterOptions,
  };
}

export default async function OrderManagementPageWrapper({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  // Check authentication
  const session = await getServerAuthSession();
  if (!session?.user) {
    redirect("/admin/auth/login");
  }

  try {
    let data = await getOrderManagementData(searchParams);
    data = JSON.parse(JSON.stringify(data)); // Deep clone to ensure serializability

    return (
      <div className="container mx-auto py-6">
        <Suspense
          fallback={
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading orders...</p>
              </div>
            </div>
          }
        >
          <OrderManagementPage initialData={data} />
        </Suspense>
      </div>
    );
  } catch (error) {
    console.error("Failed to load order management data:", error);
    return notFound();
  }
}
