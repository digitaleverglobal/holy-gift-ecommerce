import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { StatusCodes } from "http-status-codes";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { OrderModel } from "@/features/admin/orders/schema/orderSchema";
import {
  orderManagementFiltersSchema,
  type OrderManagementApiResponse,
  type OrderTableData,
} from "@/features/admin/orders/types/order-management";
import {
  buildExtendedOrdersPipeline,
  getTabCounts,
  getFilterOptions,
  transformOrderData,
  parseSearchParams,
} from "@/features/admin/orders/utils/order-management-utils";

/**
 * Order Management API Route
 *
 * This API route handles the retrieval of orders with comprehensive filtering,
 * pagination, and data population for the order management interface.
 *
 * Features:
 * - Authentication and authorization
 * - Complex MongoDB aggregation with population
 * - Date range filtering
 * - Status-based tab counts
 * - Search functionality
 * - Pagination support
 * - Data transformation for frontend consumption
 */

export async function GET(request: NextRequest) {
  try {
    // Authentication check
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Authentication required");
    }

    // Database connection
    await connectToDatabase();

    // Parse and validate request parameters
    const { searchParams } = new URL(request.url);
    const queryParams = parseSearchParams(
      Object.fromEntries(searchParams.entries())
    );
    const filters = orderManagementFiltersSchema.parse(queryParams);

    // Calculate pagination
    const skip = ((filters.page || 1) - 1) * (filters.limit || 20);
    const limit = filters.limit || 20;

    // Build and execute MongoDB aggregation pipeline
    const pipeline = buildExtendedOrdersPipeline(filters);

    const [orders, countResult, tabCounts, filterOptions] = await Promise.all([
      // Main orders query with pagination
      OrderModel.aggregate([
        ...pipeline,
        { $skip: skip } as any,
        { $limit: limit } as any,
      ]),
      // Count query for pagination
      OrderModel.aggregate([...pipeline, { $count: "total" } as any]),
      // Tab counts for status filters
      getTabCounts(filters),
      // Filter options for dropdowns
      getFilterOptions(),
    ]);

    // Calculate pagination metadata
    const totalItems = countResult[0]?.total || 0;
    const totalPages = Math.ceil(totalItems / limit);
    const currentPage = filters.page || 1;

    // Transform order data for frontend consumption
    const transformedOrders = transformOrderData(orders);

    // Build successful response
    const response: OrderManagementApiResponse = {
      success: true,
      data: {
        orders: transformedOrders as OrderTableData[],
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
      },
      message: "Orders retrieved successfully",
    };

    return createSuccessResponse(response, StatusCodes.OK);
  } catch (error) {
    console.error("Order Management API Error:", error);
    return handleApiError(error);
  }
}
