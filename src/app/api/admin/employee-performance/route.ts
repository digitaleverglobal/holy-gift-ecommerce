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

    return createSuccessResponse(
      await getEmployeePerformance(request.nextUrl.searchParams),
    );
  } catch (error) {
    console.error("Error fetching employee performance:", error);
    return handleApiError(error);
  }
}
