import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, BadRequestError } from "@/lib/errors/custom-errors";
import {
  getAvailableAgents,
  getAvailableAgentsForComplaint,
} from "@/features/admin/support/complaint/services/assignmentService";

// ═══════════════════════════════════════════════════════════════
// GET AVAILABLE AGENTS API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/admin/complaints/available-agents
 *
 * Query params:
 * - team_id: Get available agents for specific team
 * - category_id: Get available agents based on complaint category
 * - priority: Priority level (critical, urgent, normal)
 *
 * Returns list of available agents sorted by workload
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();

    const searchParams = request.nextUrl.searchParams;
    const teamId = searchParams.get("team_id");
    const categoryId = searchParams.get("category_id");
    const priority = searchParams.get("priority") as "critical" | "urgent" | "normal" | null;

    // Validate priority if provided
    if (priority && !["critical", "urgent", "normal"].includes(priority)) {
      throw new BadRequestError("Invalid priority. Must be critical, urgent, or normal");
    }

    let result: any;

    // If team_id is provided, get agents for that team
    if (teamId) {
      if (!/^[0-9a-fA-F]{24}$/.test(teamId)) {
        throw new BadRequestError("Invalid team ID format");
      }

      result = {
        type: "team",
        team_id: teamId,
        agents: await getAvailableAgents(teamId),
      };
    }
    // If category_id and priority are provided, find best team and its agents
    else if (categoryId && priority) {
      if (!/^[0-9a-fA-F]{24}$/.test(categoryId)) {
        throw new BadRequestError("Invalid category ID format");
      }

      const agentsByTeam = await getAvailableAgentsForComplaint(categoryId, priority);
      result = {
        type: "category",
        category_id: categoryId,
        priority,
        teams: agentsByTeam,
      };
    }
    // If only category_id is provided, use normal priority by default
    else if (categoryId) {
      if (!/^[0-9a-fA-F]{24}$/.test(categoryId)) {
        throw new BadRequestError("Invalid category ID format");
      }

      const agentsByTeam = await getAvailableAgentsForComplaint(
        categoryId,
        "normal"
      );
      result = {
        type: "category",
        category_id: categoryId,
        priority: "normal",
        teams: agentsByTeam,
      };
    }
    // No parameters - return error
    else {
      throw new BadRequestError(
        "Either team_id or category_id parameter is required"
      );
    }

    return createSuccessResponse({
      message: "Available agents retrieved successfully",
      data: result,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
