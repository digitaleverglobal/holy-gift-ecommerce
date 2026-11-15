import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { ensureModelsRegistered } from "@/database/models";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import { getEmployeePerformance } from "@/features/admin/employee-performance/server/getEmployeePerformance";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    await ensureModelsRegistered();

    // Get current user session
    const token = await getToken({
      req: request as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      return createSuccessResponse(null, 401, "Unauthorized");
    }
    // Same permission as the report's menu item
    if (!(await hasPermission(PERMISSIONS.REPORT.EMPLOYEE_ACTIVITY))) {
      throw new AuthorizationError();
    }

    return createSuccessResponse(
      await getEmployeePerformance(request.nextUrl.searchParams),
    );
  } catch (error) {
    console.error("Error fetching employee performance:", error);
    return handleApiError(error);
  }
}
