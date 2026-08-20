import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { ComplaintTeamModel } from "@/features/admin/support/complaintTeam/schema/complaintTeam.schema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError, BadRequestError } from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import { z } from "zod";

// ═══════════════════════════════════════════════════════════════
// TEAM MEMBERS MANAGEMENT API ROUTES
// ═══════════════════════════════════════════════════════════════

// Validation schemas
const addMemberSchema = z.object({
  agent_id: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid agent ID format"),
  role_in_team: z.enum(["agent", "senior_agent"]).default("agent"),
});

type AddMemberInput = z.infer<typeof addMemberSchema>;

/**
 * POST /api/admin/complaint-teams/[id]/members
 * Add a member to a complaint team
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { team: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot add members at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid team ID format");
    }

    const body = await request.json();
    const memberData: AddMemberInput = addMemberSchema.parse(body);

    await connectToDatabase();

    // Find team
    const team = await ComplaintTeamModel.findById(id);

    if (!team) {
      throw new NotFoundError("Complaint team not found");
    }

    if (team.status === "inactive") {
      throw new BadRequestError("Cannot add members to an inactive team");
    }

    // Verify agent exists
    const { AdminModel } = await import("@/database/models");
    const agent = await AdminModel.findById(memberData.agent_id);

    if (!agent) {
      throw new NotFoundError("Agent not found");
    }

    // Check if agent is already an active member
    const existingMember = team.team_members?.find(
      (m: any) => m.agent?.toString() === memberData.agent_id && m.active
    );

    if (existingMember) {
      throw new BadRequestError("Agent is already an active member of this team");
    }

    // Add member to team
    const updatedTeam = await (ComplaintTeamModel as any).addMember(
      id,
      memberData.agent_id,
      memberData.role_in_team
    );

    if (!updatedTeam) {
      throw new NotFoundError("Failed to add member to team");
    }

    await updatedTeam.populate([
      { path: "team_leader", select: "name email role" },
      { path: "team_members.agent", select: "name email role" },
    ]);

    // Log activity
    const userAgent = request.headers.get("user-agent") || "unknown";
    const parser = new UAParser(userAgent);
    const deviceResult = parser.getDevice();
    const device_info = {
      type: deviceResult.type || "unknown",
      brand: deviceResult.vendor || undefined,
      model: deviceResult.model || undefined,
    };

    const ip_address =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    let location_info: { city?: string; country?: string } = {};

    if (
      ip_address !== "unknown" &&
      ip_address !== "::1" &&
      ip_address !== "127.0.0.1"
    ) {
      try {
        const response = await axios.get(
          `http://ip-api.com/json/${ip_address}`,
          { timeout: 5000 }
        );
        if (response.data.status === "success") {
          location_info = {
            city: response.data.city || undefined,
            country: response.data.country || undefined,
          };
        }
      } catch (error) {
        console.error("Failed to fetch location info:", error);
      }
    }

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "update",
      entity_type: "support-ticket",
      entity_id: team._id.toString(),
      description: `${session.user.name} added ${agent.name} to complaint team ${team.team_name} (${team.team_code})`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        team_name: team.team_name,
        team_code: team.team_code,
        agent_id: memberData.agent_id,
        agent_name: agent.name,
        role_in_team: memberData.role_in_team,
      },
    });

    revalidatePath("/admin/complaint-teams");

    return createSuccessResponse({
      message: "Team member added successfully",
      team: updatedTeam.toJSON(),
    }, StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/admin/complaint-teams/[id]/members?agent_id=xxx
 * Remove/deactivate a member from a complaint team
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { team: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot remove members at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid team ID format");
    }

    const searchParams = new URL(request.url).searchParams;
    const agentId = searchParams.get("agent_id");

    if (!agentId || !/^[0-9a-fA-F]{24}$/.test(agentId)) {
      throw new BadRequestError("Valid agent_id is required");
    }

    await connectToDatabase();

    // Find team
    const team = await ComplaintTeamModel.findById(id);

    if (!team) {
      throw new NotFoundError("Complaint team not found");
    }

    // Verify agent is a member
    const member = team.team_members?.find(
      (m: any) => m.agent?.toString() === agentId && m.active
    );

    if (!member) {
      throw new NotFoundError("Agent is not an active member of this team");
    }

    // Get agent name for logging
    const { AdminModel } = await import("@/database/models");
    const agent = await AdminModel.findById(agentId);
    const agentName = agent?.name || "Unknown";

    // Remove member from team
    const updatedTeam = await (ComplaintTeamModel as any).removeMember(id, agentId);

    if (!updatedTeam) {
      throw new NotFoundError("Failed to remove member from team");
    }

    await updatedTeam.populate([
      { path: "team_leader", select: "name email role" },
      { path: "team_members.agent", select: "name email role" },
    ]);

    // Log activity
    const userAgent = request.headers.get("user-agent") || "unknown";
    const parser = new UAParser(userAgent);
    const deviceResult = parser.getDevice();
    const device_info = {
      type: deviceResult.type || "unknown",
      brand: deviceResult.vendor || undefined,
      model: deviceResult.model || undefined,
    };

    const ip_address =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    let location_info: { city?: string; country?: string } = {};

    if (
      ip_address !== "unknown" &&
      ip_address !== "::1" &&
      ip_address !== "127.0.0.1"
    ) {
      try {
        const response = await axios.get(
          `http://ip-api.com/json/${ip_address}`,
          { timeout: 5000 }
        );
        if (response.data.status === "success") {
          location_info = {
            city: response.data.city || undefined,
            country: response.data.country || undefined,
          };
        }
      } catch (error) {
        console.error("Failed to fetch location info:", error);
      }
    }

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "update",
      entity_type: "support-ticket",
      entity_id: team._id.toString(),
      description: `${session.user.name} removed ${agentName} from complaint team ${team.team_name} (${team.team_code})`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        team_name: team.team_name,
        team_code: team.team_code,
        agent_id: agentId,
        agent_name: agentName,
      },
    });

    revalidatePath("/admin/complaint-teams");

    return createSuccessResponse({
      message: "Team member removed successfully",
      team: updatedTeam.toJSON(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/admin/complaint-teams/[id]/members
 * Get all members of a complaint team
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse({
        members: [],
        total_members: 0,
      });
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid team ID format");
    }

    await connectToDatabase();

    const team = await ComplaintTeamModel.findById(id)
      .populate("team_members.agent", "name email role")
      .lean();

    if (!team) {
      throw new NotFoundError("Complaint team not found");
    }

    const teamData = team as any;
    const activeMembers = (teamData.team_members as any[])
      .filter((m: any) => m.active)
      .map((m: any) => ({
        id: m.agent._id,
        name: m.agent.name,
        email: m.agent.email,
        role: m.agent.role,
        role_in_team: m.role_in_team,
        joined_at: m.joined_at,
      }));

    return createSuccessResponse({
      team_id: id,
      team_name: teamData.team_name,
      team_code: teamData.team_code,
      members: activeMembers,
      total_members: activeMembers.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
