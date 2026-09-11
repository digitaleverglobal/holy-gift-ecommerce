import { formatCustomerAnalytics } from "@/features/admin/customers/server/formatCustomerAnalytics";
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
    const customers = (result?.data ?? []).map(formatCustomerAnalytics);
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
