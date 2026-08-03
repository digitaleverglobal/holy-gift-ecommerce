import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { querySchema } from "@/features/admin/activityLog/validation/activityLog.validation";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({
        logs: [],
        pagination: {
          page: 1,
          limit: 10,
          total: 0,
          totalPages: 0,
        },
      });
    }

    // Parse and validate query parameters
    const { searchParams } = new URL(request.url);
    const query = querySchema.parse({
      entity_type: searchParams.get("entity_type"),
      entity_id: searchParams.get("entity_id"),
      page: searchParams.get("page"),
      limit: searchParams.get("limit"),
    });

    // Connect to database
    await connectToDatabase();

    // Build query filter
    const filter: any = {};
    if (query.entity_type) {
      filter.entity_type = query.entity_type;
    }
    if (query.entity_id) {
      filter.entity_id = query.entity_id;
    }

    // Calculate pagination
    const page = query.page;
    const limit = query.limit;
    const skip = (page - 1) * limit;
    // { path: "admin_role", model: RoleModel }
    // Fetch logs with pagination and populate user_id
    const logs = await ActivityLogModel.find(filter)
      .populate({
        path: "user_id",
        select: "name email image",
        model: AdminModel,
      }) // Populate user details (adjust fields as needed)
      .sort({ created_at: -1 }) // Sort by most recent
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination metadata
    const total = await ActivityLogModel.countDocuments(filter);

    return createSuccessResponse({
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("GET activity logs error:", error);
    return handleApiError(error);
  }
}
