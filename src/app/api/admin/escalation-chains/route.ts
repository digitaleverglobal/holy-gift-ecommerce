/**
 * ═══════════════════════════════════════════════════════════════
 * ESCALATION CHAIN API ROUTES
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/escalation-chains - List all escalation chains
 * POST /api/admin/escalation-chains - Create new escalation chain
 */

import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { EscalationChainModel } from "@/features/admin/support/complaint/escalationChain/schema/escalationChain.schema";
import { ComplaintTeamModel } from "@/features/admin/support/complaintTeam/schema/complaintTeam.schema";
import { AdminModel } from "@/database/models";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError, BadRequestError } from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import { z } from "zod";

// ═══════════════════════════════════════════════════════════════
// VALIDATION SCHEMAS
// ═══════════════════════════════════════════════════════════════

const escalationLevelSchema = z.object({
  level: z.number().int().min(1).max(3),
  name: z.string().min(1).max(50),
  assigned_to: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid admin ID format"),
  email: z.string().email("Invalid email format"),
  auto_notify_hours: z.number().min(0).max(72).optional(),
  sla_response_hours: z.number().min(1).max(168).optional(),
});

const createChainSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
  team: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid team ID format"),
  levels: z.array(escalationLevelSchema).min(1, "At least one level is required"),
  is_active: z.boolean().optional(),
});

const updateChainSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  levels: z.array(escalationLevelSchema).min(1).optional(),
  is_active: z.boolean().optional(),
});

type CreateChainInput = z.infer<typeof createChainSchema>;
type UpdateChainInput = z.infer<typeof updateChainSchema>;

// ═══════════════════════════════════════════════════════════════
// GET /api/admin/escalation-chains
// ═══════════════════════════════════════════════════════════════

/**
 * List all escalation chains with optional filtering
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse({
        chains: [],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });
    }

    const searchParams = new URL(request.url).searchParams;
    const teamId = searchParams.get("team_id");
    const isActive = searchParams.get("is_active");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);

    await connectToDatabase();

    const filter: any = {};
    if (teamId) filter.team = teamId;
    if (isActive === "true") filter.is_active = true;
    if (isActive === "false") filter.is_active = false;

    const skip = (page - 1) * limit;

    const [chains, total] = await Promise.all([
      EscalationChainModel.find(filter)
        .populate("team", "team_name team_code")
        .populate("levels.assigned_to", "name email role")
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      EscalationChainModel.countDocuments(filter),
    ]);

    return createSuccessResponse({
      chains: chains.map((chain: any) => ({
        id: chain._id,
        ...chain,
      })),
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

// ═══════════════════════════════════════════════════════════════
// POST /api/admin/escalation-chains
// ═══════════════════════════════════════════════════════════════

/**
 * Create a new escalation chain
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { chain: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot create escalation chains at this time."
      );
    }

    const body = await request.json();
    const chainData: CreateChainInput = createChainSchema.parse(body);

    await connectToDatabase();

    // Verify team exists
    const team = await ComplaintTeamModel.findById(chainData.team);
    if (!team) {
      throw new NotFoundError("Complaint team not found");
    }

    // Verify all assigned admins exist
    for (const level of chainData.levels) {
      const admin = await AdminModel.findById(level.assigned_to);
      if (!admin) {
        throw new NotFoundError(`Admin with ID ${level.assigned_to} not found`);
      }
    }

    // Check if team already has an active escalation chain
    const existingChain = await EscalationChainModel.findOne({
      team: chainData.team,
      is_active: true,
    });

    if (existingChain && chainData.is_active !== false) {
      throw new BadRequestError(
        "Team already has an active escalation chain. Deactivate the existing one first."
      );
    }

    // Create escalation chain
    const chain = new EscalationChainModel({
      name: chainData.name,
      description: chainData.description,
      team: chainData.team,
      levels: chainData.levels,
      is_active: chainData.is_active !== false,
    });

    await chain.save();

    // Populate for response
    await chain.populate("team", "team_name team_code");
    await chain.populate("levels.assigned_to", "name email role");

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
      action_type: "create",
      entity_type: "escalation-chain",
      entity_id: chain._id.toString(),
      description: `${session.user.name} created escalation chain "${chain.name}" for team ${team.team_name}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        chain_name: chain.name,
        team_name: team.team_name,
        team_code: team.team_code,
        levels_count: chain.levels.length,
      },
    });

    revalidatePath("/admin/complaints");

    return createSuccessResponse({
      message: "Escalation chain created successfully",
      chain: {
        id: chain._id,
        ...chain.toJSON(),
      },
    }, StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
