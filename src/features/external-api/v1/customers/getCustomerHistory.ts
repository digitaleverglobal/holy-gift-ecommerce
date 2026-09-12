// External API v1 owns this implementation independently of admin services.
import { connectToDatabase } from "@/database/db";
import { formatCustomerAnalytics } from "./formatCustomerAnalytics";
import {
  customerAnalyticsQuerySchema,
  queryCustomerAnalytics,
} from "./customerAnalytics";
export async function getCustomerHistory(searchParams: URLSearchParams) {
  await connectToDatabase();
  const query = customerAnalyticsQuerySchema.parse(
    Object.fromEntries(searchParams),
  );
  const [result] = await queryCustomerAnalytics(query);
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
