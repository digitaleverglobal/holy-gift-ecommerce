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
import { z } from "zod";
import { requireManageTeams, requireCreateTeam } from "@/features/admin/support/complaint/lib/permissions/complaintPermissions";

// ═══════════════════════════════════════════════════════════════
// COMPLAINT TEAM MANAGEMENT API ROUTES
// ═══════════════════════════════════════════════════════════════

// Validation schemas
const createTeamSchema = z.object({
  team_name: z
    .string()
    .min(2, "Team name must be at least 2 characters")
    .max(100, "Team name cannot exceed 100 characters"),
  team_code: z
    .string()
    .min(3, "Team code must be at least 3 characters")
    .max(20, "Team code cannot exceed 20 characters")
    .regex(/^[A-Z0-9-]+$/, "Team code can only contain uppercase letters, numbers, and hyphens")
    .optional(),
  team_description: z.string().max(500, "Description cannot exceed 500 characters").optional(),
  team_leader: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid team leader ID format"),
  team_specialization: z.enum(["general", "billing", "technical", "shipping", "product", "refund", "other"], {
    message: "Invalid specialization type",
  }).optional(),
  sla_config: z.object({
    critical_hours: z.number().min(1).max(24).optional(),
    urgent_hours: z.number().min(4).max(72).optional(),
    normal_hours: z.number().min(24).max(168).optional(),
  }).optional(),
  escalation_config: z.object({
    level_1_hours: z.number().min(1).optional(),
    level_2_hours: z.number().min(1).optional(),
    level_3_hours: z.number().min(1).optional(),
    auto_escalate: z.boolean().optional(),
  }).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

const updateTeamSchema = z.object({
  team_name: z
    .string()
    .min(2, "Team name must be at least 2 characters")
    .max(100, "Team name cannot exceed 100 characters")
    .optional(),
  team_description: z.string().max(500, "Description cannot exceed 500 characters").optional(),
  team_leader: z
    .string()
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid team leader ID format")
    .optional(),
  team_specialization: z.enum(["general", "billing", "technical", "shipping", "product", "refund", "other"], {
    message: "Invalid specialization type",
  }).optional(),
  sla_config: z.object({
    critical_hours: z.number().min(1).max(24).optional(),
    urgent_hours: z.number().min(4).max(72).optional(),
    normal_hours: z.number().min(24).max(168).optional(),
  }).optional(),
  escalation_config: z.object({
    level_1_hours: z.number().min(1).optional(),
    level_2_hours: z.number().min(1).optional(),
    level_3_hours: z.number().min(1).optional(),
    auto_escalate: z.boolean().optional(),
  }).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

type CreateTeamInput = z.infer<typeof createTeamSchema>;
type UpdateTeamInput = z.infer<typeof updateTeamSchema>;

/**
 * GET /api/admin/complaint-teams
 * List all complaint teams with filtering
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireManageTeams();

    if (await isSafeModeActive()) {
      return createSuccessResponse({
        teams: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });
    }

    const searchParams = new URL(request.url).searchParams;
    const status = searchParams.get("status") || "active";
    const specialization = searchParams.get("specialization");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
    const sort = searchParams.get("sort") || "team_name";
    const order = searchParams.get("order") || "asc";

    const filter: any = {};

    if (status === "active" || status === "inactive") {
      filter.status = status;
    }

    if (specialization) {
      filter.team_specialization = specialization;
    }

    if (search) {
      filter.$or = [
        { team_name: { $regex: search, $options: "i" } },
        { team_code: { $regex: search, $options: "i" } },
        { team_description: { $regex: search, $options: "i" } },
      ];
    }

    await connectToDatabase();

    const skip = (page - 1) * limit;
    const sortObj: Record<string, 1 | -1> = {
      [sort]: order === "asc" ? 1 : -1,
    };

    const [teams, total] = await Promise.all([
      ComplaintTeamModel.find(filter)
        .populate("team_leader", "name email role")
        .populate("team_members.agent", "name email role")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ComplaintTeamModel.countDocuments(filter),
    ]);

    // Get active complaint count for each team
    const teamsWithStats = await Promise.all(
      teams.map(async (team: any) => {
        const activeComplaints = await SupportModel.countDocuments({
          complaint_team: team._id,
          status: { $in: ["pending", "inprogress"] },
        });

        // Ensure sla_config has defaults (lean() doesn't apply schema defaults)
        const sla_config = team.sla_config || {
          critical_hours: 4,
          urgent_hours: 24,
          normal_hours: 72,
        };

        // Ensure escalation_config has defaults
        const escalation_config = team.escalation_config || {
          level_1_hours: 2,
          level_2_hours: 3,
          level_3_hours: 4,
          auto_escalate: true,
        };

        return {
          ...team,
          id: team._id,
          _id: undefined,
          active_complaints: activeComplaints,
          sla_config,
          escalation_config,
        };
      })
    );

    return createSuccessResponse({
      teams: teamsWithStats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/admin/complaint-teams
 * Create a new complaint team
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Permission check
    await requireCreateTeam();

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { team: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot create teams at this time."
      );
    }

    const body = await request.json();
    const teamData: CreateTeamInput = createTeamSchema.parse(body);

    await connectToDatabase();

    // Verify team leader exists
    const { AdminModel } = await import("@/database/models");
    const leader = await AdminModel.findById(teamData.team_leader);

    if (!leader) {
      throw new NotFoundError("Team leader not found");
    }

    // Codes remain unique after soft deletion so historical references remain valid.
    // Reusing an inactive code restores that team rather than inserting a duplicate.
    let inactiveTeamToRestore: any = null;
    if (teamData.team_code) {
      const existingTeam = await ComplaintTeamModel.findOne({
        team_code: teamData.team_code.toUpperCase(),
      });

      if (existingTeam) {
        if (existingTeam.status === "active") {
          throw new BadRequestError("An active team with this code already exists");
        }
        inactiveTeamToRestore = existingTeam;
      }
    }

    const team = inactiveTeamToRestore || new ComplaintTeamModel({ team_members: [] });
    team.set({
      ...teamData,
      status: inactiveTeamToRestore ? "active" : (teamData.status || "active"),
      team_code: teamData.team_code?.toUpperCase(),
    });

    await team.save();

    // Populate team leader for response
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
      action_type: inactiveTeamToRestore ? "update" : "create",
      entity_type: "support-ticket",
      entity_id: team._id.toString(),
      description: `${session.user.name} ${inactiveTeamToRestore ? "restored" : "created"} complaint team ${team.team_name} (${team.team_code})`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        team_name: team.team_name,
        team_code: team.team_code,
        team_specialization: team.team_specialization,
      },
    });

    revalidatePath("/admin/complaint-teams");

    return createSuccessResponse({
      message: inactiveTeamToRestore
        ? "Complaint team restored successfully"
        : "Complaint team created successfully",
      restored: Boolean(inactiveTeamToRestore),
      team: team.toJSON(),
    }, StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/admin/complaint-teams/[id]
 * Update a complaint team (handled in [id]/route.ts)
 * This is a placeholder - actual implementation is in the [id] folder
 */
export async function PUT() {
  return createSuccessResponse(
    { message: "Please use the [id] endpoint for updating teams" },
    StatusCodes.METHOD_NOT_ALLOWED
  );
}

/**
 * DELETE /api/admin/complaint-teams/[id]
 * Delete a complaint team (handled in [id]/route.ts)
 * This is a placeholder - actual implementation is in the [id] folder
 */
export async function DELETE() {
  return createSuccessResponse(
    { message: "Please use the [id] endpoint for deleting teams" },
    StatusCodes.METHOD_NOT_ALLOWED
  );
}
