import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import {
  createAgentConfig,
  updateAgentConfig,
  getAllAgentConfigs,
  getAgentConfigById,
  deleteAgentConfig,
} from "@/features/admin/agent-incentive/services/agentConfigService";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { createSuccessResponse } from "@/lib/errors/error-handler";

/**
 * GET /api/admin/agent-incentive/config
 * Get all agent configurations or a specific config by ID
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const { searchParams } = new URL(req.url);
    const configId = searchParams.get("config_id");
    const agentType = searchParams.get("agent_type");
    const status = searchParams.get("status");

    if (configId) {
      const config = await getAgentConfigById(configId);
      if (!config) {
        return NextResponse.json(
          { error: "Configuration not found" },
          { status: 404 },
        );
      }
      return NextResponse.json({ success: true, data: config });
    }

    const filters: any = {};
    if (agentType) {
      filters.agent_type = agentType as "CS" | "TS";
    }
    if (status) {
      filters.status = status as "active" | "inactive";
    }

    const configs = await getAllAgentConfigs(filters);
    return NextResponse.json({ success: true, data: configs });
  } catch (error: any) {
    console.error("Error fetching agent configs:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/admin/agent-incentive/config
 * Create new agent configuration
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      config_name,
      agent_type,
      monthly_target,
      incentive,
      return_limit,
      shipping_deduction_per_order,
      status,
    } = body;

    // Validate required fields
    if (!config_name || !agent_type) {
      return NextResponse.json(
        { error: "config_name and agent_type are required" },
        { status: 400 },
      );
    }

    if (!incentive || !incentive.type || incentive.value === undefined) {
      return NextResponse.json(
        { error: "incentive type and value are required" },
        { status: 400 },
      );
    }

    const config = await createAgentConfig({
      config_name,
      agent_type,
      monthly_target: monthly_target || {
        confirmed_orders: 0,
        sales_amount: 0,
      },
      incentive,
      return_limit: return_limit || {
        max_percentage: 10,
        penalty_per_parcel: 0,
      },
      shipping_deduction_per_order: shipping_deduction_per_order || 0,
      status: status || "active",
    } as any);

    return NextResponse.json({
      success: true,
      message: "Configuration created successfully",
      data: config,
    });
  } catch (error: any) {
    console.error("Error creating agent config:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/admin/agent-incentive/config
 * Update agent configuration
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { config_id, ...updateData } = body;

    if (!config_id) {
      return NextResponse.json(
        { error: "config_id is required" },
        { status: 400 },
      );
    }

    const config = await updateAgentConfig(config_id, updateData);

    if (!config) {
      return NextResponse.json(
        { error: "Configuration not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Configuration updated successfully",
      data: config,
    });
  } catch (error: any) {
    console.error("Error updating agent config:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/admin/agent-incentive/config
 * Delete agent configuration
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const configId = searchParams.get("config_id");

    if (!configId) {
      return NextResponse.json(
        { error: "config_id is required" },
        { status: 400 },
      );
    }

    const deleted = await deleteAgentConfig(configId);

    if (!deleted) {
      return NextResponse.json(
        { error: "Configuration not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Configuration deleted successfully",
    });
  } catch (error: any) {
    console.error("Error deleting agent config:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}
