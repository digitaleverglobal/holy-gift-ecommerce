import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { SLAConfigurationModel } from "@/features/admin/support/slaConfiguration/schema/slaConfiguration.schema";
import { StatusCodes } from "http-status-codes";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError, BadRequestError } from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";

// ═══════════════════════════════════════════════════════════════
// INDIVIDUAL SLA CONFIGURATION API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * GET /api/admin/sla-configs/[id]
 * Get a single SLA configuration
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
      throw new NotFoundError("Invalid SLA configuration ID format");
    }

    await connectToDatabase();

    const slaConfig = await SLAConfigurationModel.findById(id)
      .populate("sla_rules.complaint_category")
      .lean();

    if (!slaConfig) {
      throw new NotFoundError("SLA configuration not found");
    }

    return createSuccessResponse({
      message: "SLA configuration retrieved successfully",
      sla_config: slaConfig,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/admin/sla-configs/[id]
 * Update an SLA configuration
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
        { sla_config: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot update SLA configurations at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid SLA configuration ID format");
    }

    const body = await request.json();

    await connectToDatabase();

    const slaConfig = await SLAConfigurationModel.findById(id);

    if (!slaConfig) {
      throw new NotFoundError("SLA configuration not found");
    }

    // If setting as default, remove default flag from others
    if (body.is_default === true) {
      await SLAConfigurationModel.updateMany(
        { _id: { $ne: id }, is_default: true },
        { is_default: false }
      );
    }

    // Update fields
    const updatableFields = [
      "name",
      "description",
      "is_default",
      "sla_rules",
      "escalation_rules",
      "active",
    ];

    for (const field of updatableFields) {
      if (body[field] !== undefined) {
        (slaConfig as any)[field] = body[field];
      }
    }

    slaConfig.updated_by = session.user._id;
    await slaConfig.save();

    // Populate category details for response
    await slaConfig.populate("sla_rules.complaint_category");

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
      entity_type: "sla-configuration",
      entity_id: slaConfig._id.toString(),
      description: `${session.user.name} updated SLA configuration "${slaConfig.name}"`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        sla_config_name: slaConfig.name,
        updated_fields: updatableFields.filter((f) => body[f] !== undefined),
      },
    });

    revalidatePath("/admin/complaints/sla");

    return createSuccessResponse({
      message: "SLA configuration updated successfully",
      sla_config: slaConfig.toJSON(),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/admin/sla-configs/[id]
 * Delete an SLA configuration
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
        { sla_config: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot delete SLA configurations at this time."
      );
    }

    const { id } = params;

    if (!id || !/^[0-9a-fA-F]{24}$/.test(id)) {
      throw new NotFoundError("Invalid SLA configuration ID format");
    }

    await connectToDatabase();

    const slaConfig = await SLAConfigurationModel.findById(id);

    if (!slaConfig) {
      throw new NotFoundError("SLA configuration not found");
    }

    // Prevent deletion of default configuration
    if (slaConfig.is_default) {
      throw new BadRequestError(
        "Cannot delete the default SLA configuration. Set another as default first."
      );
    }

    const configName = slaConfig.name;

    await SLAConfigurationModel.findByIdAndDelete(id);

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
      entity_type: "sla-configuration",
      entity_id: id,
      description: `${session.user.name} deleted SLA configuration "${configName}"`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        sla_config_name: configName,
      },
    });

    revalidatePath("/admin/complaints/sla");

    return createSuccessResponse({
      message: "SLA configuration deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
