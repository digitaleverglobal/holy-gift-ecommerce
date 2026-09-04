/**
 * ═══════════════════════════════════════════════════════════════
 * ESCALATION CHAIN [ID] API ROUTES
 * ═══════════════════════════════════════════════════════════════
 *
 * GET /api/admin/escalation-chains/[id] - Get escalation chain by ID
 * PUT /api/admin/escalation-chains/[id] - Update escalation chain
 * DELETE /api/admin/escalation-chains/[id] - Delete escalation chain
 */

import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { EscalationChainModel } from "@/features/admin/support/complaint/escalationChain/schema/escalationChain.schema";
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
// VALIDATION SCHEMA
// ═══════════════════════════════════════════════════════════════

const escalationLevelSchema = z.object({
  level: z.number().int().min(1).max(3),
  name: z.string().min(1).max(50),
  assigned_to: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid admin ID format"),
  email: z.string().email("Invalid email format"),
  auto_notify_hours: z.number().min(0).max(72).optional(),
  sla_response_hours: z.number().min(1).max(168).optional(),
});

const updateChainSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional(),
  levels: z.array(escalationLevelSchema).min(1).optional(),
  is_active: z.boolean().optional(),
}).passthrough(); // Allow additional fields without error

type UpdateChainInput = z.infer<typeof updateChainSchema>;

// ═══════════════════════════════════════════════════════════════
// GET /api/admin/escalation-chains/[id]
// ═══════════════════════════════════════════════════════════════

/**
 * Get escalation chain by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid escalation chain ID format");
    }

    await connectToDatabase();

    const chain = await EscalationChainModel.findById(id)
      .populate("team", "team_name team_code")
      .populate("levels.assigned_to", "name email role")
      .lean();

    if (!chain) {
      throw new NotFoundError("Escalation chain not found");
    }

    return createSuccessResponse({
      chain: {
        id: chain._id,
        ...chain,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════
// PUT /api/admin/escalation-chains/[id]
// ═══════════════════════════════════════════════════════════════

/**
 * Update escalation chain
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
        { chain: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot update escalation chains at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid escalation chain ID format");
    }

    const body = await request.json();
    const updateData: UpdateChainInput = updateChainSchema.parse(body);

    await connectToDatabase();

    const chain = await EscalationChainModel.findById(id);
    if (!chain) {
      throw new NotFoundError("Escalation chain not found");
    }

    // If updating levels, verify all assigned admins exist
    if (updateData.levels) {
      for (const level of updateData.levels) {
        const admin = await AdminModel.findById(level.assigned_to);
        if (!admin) {
          throw new NotFoundError(`Admin with ID ${level.assigned_to} not found`);
        }
      }
    }

    // If activating, check if team already has an active chain
    if (updateData.is_active === true) {
      const existingActiveChain = await EscalationChainModel.findOne({
        team: chain.team,
        is_active: true,
        _id: { $ne: id },
      });

      if (existingActiveChain) {
        throw new BadRequestError(
          "Team already has an active escalation chain. Deactivate the existing one first."
        );
      }
    }

    // Update chain using findOneAndUpdate to avoid validation on unchanged fields
    const updateFields: any = {};
    if (updateData.name) updateFields.name = updateData.name;
    if (updateData.description !== undefined) updateFields.description = updateData.description;
    if (updateData.levels) updateFields.levels = updateData.levels;
    if (updateData.is_active !== undefined) updateFields.is_active = updateData.is_active;

    const updatedChain = await EscalationChainModel.findByIdAndUpdate(
      id,
      { $set: updateFields },
      { new: true, runValidators: false, validate: false } // Completely bypass validation
    );

    if (!updatedChain) {
      throw new NotFoundError("Failed to update escalation chain");
    }

    // Populate for response
    await updatedChain.populate("team", "team_name team_code");
    await updatedChain.populate("levels.assigned_to", "name email role");

    // Use updatedChain instead of chain for logging
    const chainForLog = updatedChain;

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

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "update",
      entity_type: "escalation-chain",
      entity_id: updatedChain._id.toString(),
      description: `${session.user.name} updated escalation chain "${updatedChain.name}"`,
      ip_address,
      user_agent: userAgent,
      device_info,
      status: "success",
      metadata: {
        chain_name: updatedChain.name,
        updates: Object.keys(updateData),
      },
    });

    revalidatePath("/admin/complaints");

    return createSuccessResponse({
      message: "Escalation chain updated successfully",
      chain: {
        id: updatedChain._id,
        ...updatedChain.toJSON(),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

// ═══════════════════════════════════════════════════════════════
// DELETE /api/admin/escalation-chains/[id]
// ═══════════════════════════════════════════════════════════════

/**
 * Delete escalation chain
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
        { success: false },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot delete escalation chains at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid escalation chain ID format");
    }

    await connectToDatabase();

    const chain = await EscalationChainModel.findById(id);
    if (!chain) {
      throw new NotFoundError("Escalation chain not found");
    }

    const chainName = chain.name;
    const chainId = chain._id.toString();

    await chain.deleteOne();

    // Log activity
    const userAgent = request.headers.get("user-agent") || "unknown";

    await ActivityLogModel.create({
      user_id: session.user._id,
      role: session.user.role,
      action_type: "delete",
      entity_type: "escalation-chain",
      entity_id: chainId,
      description: `${session.user.name} deleted escalation chain "${chainName}"`,
      ip_address: request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown",
      user_agent: userAgent,
      status: "success",
      metadata: {
        chain_name: chainName,
      },
    });

    revalidatePath("/admin/complaints");

    return createSuccessResponse({
      message: "Escalation chain deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
