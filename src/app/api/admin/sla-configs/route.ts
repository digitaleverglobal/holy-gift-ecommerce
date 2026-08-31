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
import { AuthorizationError, BadRequestError } from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";
import { z } from "zod";

// ═══════════════════════════════════════════════════════════════
// SLA CONFIGURATION VALIDATION SCHEMA
// ═══════════════════════════════════════════════════════════════

const slaRuleSchema = z.object({
  complaint_category: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid category ID"),
  priority: z.enum(["critical", "urgent", "normal"]),
  response_time_hours: z.number().min(1).max(168),
  resolution_time_hours: z.number().min(1).max(168),
  working_hours_only: z.boolean().default(false),
});

const escalationRuleSchema = z.object({
  condition: z.enum(["overdue", "customer_escalation", "sla_warning"]),
  escalate_to: z.enum(["team_lead", "manager", "director"]),
  auto_escalate: z.boolean().default(false),
});

const createSLAConfigSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  is_default: z.boolean().default(false),
  sla_rules: z.array(slaRuleSchema).min(1),
  escalation_rules: z.array(escalationRuleSchema).optional(),
  active: z.boolean().default(true),
});

// ═══════════════════════════════════════════════════════════════
// SLA CONFIGURATION API ROUTE
// ═══════════════════════════════════════════════════════════════

/**
 * POST /api/admin/sla-configs
 * Create a new SLA configuration
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse(
        { sla_config: null },
        StatusCodes.SERVICE_UNAVAILABLE,
        "System is in safe mode. Cannot create SLA configurations at this time."
      );
    }

    const body = await request.json();
    const slaConfigData = createSLAConfigSchema.parse(body);

    await connectToDatabase();

    // If setting as default, remove default flag from others
    if (slaConfigData.is_default) {
      await SLAConfigurationModel.updateMany(
        { is_default: true },
        { is_default: false }
      );
    }

    // Create SLA configuration
    const slaConfig = await SLAConfigurationModel.create({
      ...slaConfigData,
      created_by: session.user._id,
      updated_by: session.user._id,
    });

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
      action_type: "create",
      entity_type: "sla-configuration",
      entity_id: slaConfig._id.toString(),
      description: `${session.user.name} created SLA configuration "${slaConfigData.name}"`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        sla_config_name: slaConfigData.name,
        is_default: slaConfigData.is_default,
        rules_count: slaConfigData.sla_rules.length,
      },
    });

    revalidatePath("/admin/complaints/sla");

    return createSuccessResponse(
      {
        message: "SLA configuration created successfully",
        sla_config: slaConfig.toJSON(),
      },
      StatusCodes.CREATED
    );
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * GET /api/admin/sla-configs
 * List all SLA configurations
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    const searchParams = request.nextUrl.searchParams;
    const active = searchParams.get("active");
    const category_id = searchParams.get("category_id");

    await connectToDatabase();

    const filter: any = {};

    if (active !== null) {
      filter.active = active === "true";
    }

    if (category_id) {
      filter["sla_rules.complaint_category"] = category_id;
    }

    const slaConfigs = await SLAConfigurationModel.find(filter)
      .populate("sla_rules.complaint_category")
      .sort({ is_default: -1, created_at: -1 })
      .lean();

    return createSuccessResponse({
      message: "SLA configurations retrieved successfully",
      sla_configs: slaConfigs,
      count: slaConfigs.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
