import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { ComplaintTeamModel } from "@/features/admin/support/complaintTeam/schema/complaintTeam.schema";
import { SupportModel } from "@/features/admin/support/support/schema/support.schema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError, BadRequestError } from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";

// ═══════════════════════════════════════════════════════════════
// INDIVIDUAL COMPLAINT TEAM API ROUTES
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/admin/complaint-teams/[id]
 * Get a single complaint team by ID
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
      return createSuccessResponse(
        { team: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot fetch team details at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid team ID format");
    }

    await connectToDatabase();

    const team: any = await ComplaintTeamModel.findById(id)
      .populate("team_leader", "name email role")
      .populate("team_members.agent", "name email role")
      .lean();

    if (!team) {
      throw new NotFoundError("Complaint team not found");
    }

    // Get team statistics
    const [activeComplaints, totalComplaints, resolvedComplaints] = await Promise.all([
      SupportModel.countDocuments({
        complaint_team: id,
        status: { $in: ["pending", "inprogress"] },
      }),
      SupportModel.countDocuments({ complaint_team: id }),
      SupportModel.countDocuments({
        complaint_team: id,
        status: "resolved",
      }),
    ]);

    // Get SLA breach statistics
    const slaBreached = await SupportModel.countDocuments({
      complaint_team: id,
      sla_breach_at: { $ne: null },
    });

    return createSuccessResponse({
      team: {
        id: team._id,
        team_name: team.team_name,
        team_code: team.team_code,
        team_description: team.team_description,
        team_specialization: team.team_specialization,
        team_leader: team.team_leader,
        team_members: team.team_members,
        sla_config: team.sla_config,
        escalation_config: team.escalation_config,
        status: team.status,
        created_at: team.created_at,
        updated_at: team.updated_at,
        active_members_count: team.active_members_count,
      },
      statistics: {
        active_complaints: activeComplaints,
        total_complaints: totalComplaints,
        resolved_complaints: resolvedComplaints,
        sla_breached: slaBreached,
        resolution_rate: totalComplaints > 0 ? Math.round((resolvedComplaints / totalComplaints) * 100) : 0,
        active_members: team.team_members?.filter((m: any) => m.active).length || 0,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/admin/complaint-teams/[id]
 * Update a complaint team
 */
export async function PUT(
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
        "System is in safe mode. Cannot update teams at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid team ID format");
    }

    const body = await request.json();

    await connectToDatabase();

    const team = await ComplaintTeamModel.findById(id);

    if (!team) {
      throw new NotFoundError("Complaint team not found");
    }

    // Allowed fields to update
    const allowedUpdates = [
      "team_name",
      "team_description",
      "team_leader",
      "team_specialization",
      "sla_config",
      "escalation_config",
      "status",
    ];

    // Verify team leader if being updated
    if (body.team_leader && body.team_leader !== team.team_leader?.toString()) {
      const { AdminModel } = await import("@/database/models");
      const leader = await AdminModel.findById(body.team_leader);

      if (!leader) {
        throw new NotFoundError("Team leader not found");
      }
    }

    // Apply updates
    for (const field of allowedUpdates) {
      if (body[field] !== undefined) {
        (team as any)[field] = body[field];
        // Mark nested objects as modified for Mongoose
        if (field === 'sla_config' || field === 'escalation_config') {
          team.markModified(field);
        }
      }
    }

    await team.save();

    await team.populate("team_leader", "name email role");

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
      description: `${session.user.name} updated complaint team ${team.team_name} (${team.team_code})`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        team_name: team.team_name,
        team_code: team.team_code,
      },
    });

    revalidatePath("/admin/complaint-teams");

    return createSuccessResponse({
      message: "Complaint team updated successfully",
      team: team.toJSON(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/admin/complaint-teams/[id]
 * Delete (deactivate) a complaint team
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
        "System is in safe mode. Cannot delete teams at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid team ID format");
    }

    await connectToDatabase();

    const team = await ComplaintTeamModel.findById(id);

    if (!team) {
      throw new NotFoundError("Complaint team not found");
    }

    // Check if team has active complaints
    const activeComplaints = await SupportModel.countDocuments({
      complaint_team: id,
      status: { $in: ["pending", "inprogress"] },
    });

    if (activeComplaints > 0) {
      throw new BadRequestError(
        `Cannot delete team with ${activeComplaints} active complaint(s). Please reassign or resolve them first.`
      );
    }

    // Store team info before deletion
    const teamName = team.team_name;
    const teamCode = team.team_code;

    // Soft delete by setting status to inactive
    team.status = "inactive";
    await team.save();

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
      action_type: "delete",
      entity_type: "complaint-team",
      entity_id: team._id.toString(),
      description: `${session.user.name} deactivated complaint team ${teamName} (${teamCode})`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        team_name: teamName,
        team_code: teamCode,
      },
    });

    revalidatePath("/admin/complaint-teams");

    return createSuccessResponse({
      message: "Complaint team deactivated successfully",
      team_code: teamCode,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
