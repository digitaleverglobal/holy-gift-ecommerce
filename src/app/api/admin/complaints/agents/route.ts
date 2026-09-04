import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";

// ═══════════════════════════════════════════════════════════════
// GET ALL ADMINS (AGENTS) API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/admin/complaints/agents
 *
 * Returns list of all admins/agents that can be assigned complaints
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();

    const { AdminModel } = await import("@/database/models");

    // Admin accounts use `isActive`; there is no `status` field on this model.
    // Keep every active admin role assignable, including custom permission roles
    // stored in `admin_role`.
    const agents = await AdminModel.find({
      isActive: true,
    })
      .select("_id name email role")
      .sort({ name: 1 })
      .lean();

    return createSuccessResponse({
      message: "Agents retrieved successfully",
      data: {
        agents: agents.map((agent: any) => ({
          _id: agent._id.toString(),
          name: agent.name || "Unknown",
          email: agent.email || "",
          role: agent.role || "admin",
        })),
        total: agents.length,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
