import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateSearchParams } from "@/utils/validation";
import { paginationSchema } from "@/features/admin/incomes/income/validation/income.validation";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // ✅ Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // ✅ Connect DB
    await connectToDatabase();

    // ✅ Parse query params
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    const admin_id = searchParams.get("admin_id");
    const start_date = searchParams.get("start_date");
    const end_date = searchParams.get("end_date");

    // ✅ Build filter
    const filter: any = {};
    if (admin_id) {
      filter.user_id = admin_id;
    }
    if (start_date || end_date) {
      filter.created_at = {};
      if (start_date) {
        filter.created_at.$gte = new Date(start_date);
      }
      if (end_date) {
        filter.created_at.$lte = new Date(end_date);
      }
    }

    // ✅ Pagination + sorting
    const skip = (page - 1) * limit;
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // ✅ Fetch logs
    const [logs, total] = await Promise.all([
      ActivityLogModel.find(filter)
        .populate({
          path: "user_id",
          select: "name email image",
          model: AdminModel,
        })
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLogModel.countDocuments(filter),
    ]);

    return createSuccessResponse({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        admin_id: admin_id || null,
        start_date: start_date || null,
        end_date: end_date || null,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
