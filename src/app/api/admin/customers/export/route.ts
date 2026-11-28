import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { handleApiError } from "@/lib/errors/error-handler";
import {
  AppError,
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { ErrorCodes } from "@/lib/types/api";
import {
  customerAnalyticsQuerySchema,
  isQueryTimeout,
  queryCustomerAnalytics,
} from "@/features/admin/customers/server/customerAnalytics";
import {
  buildCustomerExportFile,
  CUSTOMER_EXPORT_MAX_ROWS,
} from "@/features/admin/customers/server/customerExport";

export const maxDuration = 300;

const formatSchema = z.enum(["csv", "xlsx"]).default("xlsx");

/**
 * Exports every customer matching the current filters (not just one page).
 * Accepts the same query params as /api/admin/customers/analytics plus
 * `format=csv|xlsx`.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");
    if (!(await hasPermission(PERMISSIONS.CUSTOMER.EXPORT)))
      throw new AuthorizationError();

    const params = Object.fromEntries(request.nextUrl.searchParams);
    const format = formatSchema.parse(params.format || undefined);
    const query = customerAnalyticsQuerySchema
      .omit({ page: true, limit: true })
      .parse(params);

    let customers: any[] = [];
    if (!(await isSafeModeActive())) {
      await connectToDatabase();
      try {
        customers = await queryCustomerAnalytics(
          { ...query, page: 1, limit: 100 },
          false,
          { maximumRows: CUSTOMER_EXPORT_MAX_ROWS + 1, maxTimeMS: 240_000 },
        );
      } catch (error) {
        if (isQueryTimeout(error))
          throw new AppError(
            "Export took too long. Narrow the filters (for example add an order date range) and try again.",
            504,
            ErrorCodes.INTERNAL_SERVER_ERROR,
          );
        throw error;
      }
    }
    if (customers.length > CUSTOMER_EXPORT_MAX_ROWS)
      throw new BadRequestError(
        `Export is larger than ${CUSTOMER_EXPORT_MAX_ROWS.toLocaleString()} customers. Narrow the filters and try again.`,
      );

    const file = buildCustomerExportFile(customers, format);
    return new NextResponse(new Uint8Array(file.body), {
      headers: {
        "Content-Type": file.contentType,
        "Content-Disposition": `attachment; filename="${file.filename}"`,
        "X-Total-Count": String(customers.length),
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
