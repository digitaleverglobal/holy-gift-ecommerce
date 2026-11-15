import { connectToDatabase } from "@/database/db";
import { AppError } from "@/lib/errors/custom-errors";
import { ErrorCodes } from "@/lib/types/api";
import { formatCustomerAnalytics } from "./formatCustomerAnalytics";
import {
  customerAnalyticsQuerySchema,
  isQueryTimeout,
  queryCustomerAnalytics,
} from "./customerAnalytics";

export const CUSTOMER_QUERY_TIMEOUT_MESSAGE =
  "This filter combination took too long to load. Narrow the filters (for example add an order date range) and try again.";

export async function getCustomerHistory(
  searchParams: URLSearchParams,
  { maxTimeMS = 45_000 }: { maxTimeMS?: number } = {},
) {
  await connectToDatabase();
  const query = customerAnalyticsQuerySchema.parse(
    Object.fromEntries(searchParams),
  );
  let result: any;
  try {
    [result] = await queryCustomerAnalytics(query, true, { maxTimeMS });
  } catch (error) {
    if (isQueryTimeout(error))
      throw new AppError(
        CUSTOMER_QUERY_TIMEOUT_MESSAGE,
        504,
        ErrorCodes.INTERNAL_SERVER_ERROR,
      );
    throw error;
  }
  const total = result?.metadata?.[0]?.total ?? 0;
  const customers = (result?.data ?? []).map(formatCustomerAnalytics);
  return {
    customers,
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
      hasNext: query.page * query.limit < total,
      hasPrev: query.page > 1,
    },
  };
}

export const emptyCustomerHistory = (page = 1, limit = 10) => ({
  customers: [],
  pagination: {
    page,
    limit,
    total: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  },
});
