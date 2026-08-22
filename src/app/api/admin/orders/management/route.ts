import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { StatusCodes } from "http-status-codes";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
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
  const startTime = Date.now(); // Performance monitoring

  try {
    // Authentication check
    const session = await getServerAuthSession();
    if (!session?.user) {
      throw new AuthorizationError("Authentication required");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      const { searchParams } = new URL(request.url);
      const filters = orderManagementFiltersSchema.parse(
        Object.fromEntries(searchParams.entries())
      );

      const limit = filters.limit || 20;
      const currentPage = filters.page || 1;

      const emptyResponse: OrderManagementApiResponse = {
        success: true,
        data: {
          orders: [],
          pagination: {
            currentPage,
            totalPages: 0,
            totalItems: 0,
            itemsPerPage: limit,
            hasNextPage: false,
            hasPrevPage: false,
          },
          tabCounts: {
            all: 0,
            today: 0,
            pending: 0,
            confirmed: 0,
            in_courier: 0,
            delivered: 0,
            cancelled: 0,
            returned: 0,
          },
          filterOptions: {
            orderSources: [],
            orderTags: [],
            customerTags: [],
            districts: [],
            employees: [],
          },
        },
        message: "Orders retrieved successfully",
      };

      return createSuccessResponse(emptyResponse, StatusCodes.OK);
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
    const pipelineStartTime = Date.now();
    const pipeline = buildExtendedOrdersPipeline(filters);
    console.log(`Pipeline build time: ${Date.now() - pipelineStartTime}ms`);

    const queryStartTime = Date.now();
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
    console.log(`Database query time: ${Date.now() - queryStartTime}ms`);

    // Calculate pagination metadata
    const totalItems = countResult[0]?.total || 0;
    const totalPages = Math.ceil(totalItems / limit);
    const currentPage = filters.page || 1;

    // Transform order data for frontend consumption
    const transformStartTime = Date.now();
    const transformedOrders = transformOrderData(orders);

    // Debug: Check first order for cross-sell fields
    if (orders.length > 0) {
      console.log("First order raw data:", {
        has_additional_products: orders[0].has_additional_products,
        sale_type: orders[0].sale_type,
        additional_products_amount: orders[0].additional_products_amount,
      });
      console.log("First order transformed data:", {
        has_additional_products: transformedOrders[0].has_additional_products,
        sale_type: transformedOrders[0].sale_type,
        additional_products_amount: transformedOrders[0].additional_products_amount,
      });
    }

    console.log(
      `Data transformation time: ${Date.now() - transformStartTime}ms`
    );

    console.log(`Total API request time: ${Date.now() - startTime}ms`);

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
    console.error(`Failed request time: ${Date.now() - startTime}ms`);
    return handleApiError(error);
  }
}
