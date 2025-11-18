import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { POSSessionModel } from "@/features/admin/pos/schema/posSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const status = searchParams.get("status");

    // Build filter
    const filter: any = {};
    if (status && (status === "open" || status === "closed")) {
      filter.status = status;
    }

    // Calculate skip
    const skip = (page - 1) * limit;

    // Fetch sessions with pagination
    const [sessions, total] = await Promise.all([
      POSSessionModel.find(filter)
        .populate({
          path: "opened_by",
          model: AdminModel,
          select: "name email",
        })
        .populate({
          path: "closed_by",
          model: AdminModel,
          select: "name email",
        })
        .sort({ start_time: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      POSSessionModel.countDocuments(filter),
    ]);

    const pagination = {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };

    return createSuccessResponse({
      sessions,
      pagination,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
