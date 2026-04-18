import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateSearchParams } from "@/utils/validation";
import { reportSummaryFiltersSchema } from "@/features/admin/Reports/Summary/validation/report-summary.validation";
import { getReportSummary } from "@/features/admin/Reports/Summary/lib/api/getReportSummaryServer";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Validate and parse search parameters
    const searchParams = new URL(request.url).searchParams;
    const filters = validateSearchParams(
      searchParams,
      reportSummaryFiltersSchema
    );

    // Get report summary data
    const reportData = await getReportSummary(filters);

    return createSuccessResponse(reportData);
  } catch (error) {
    return handleApiError(error);
  }
}
