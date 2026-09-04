import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import {
  assignAgentRole,
  getCurrentAgentRole,
  getAgentRoleHistory,
  deactivateAgentRole,
} from "@/features/admin/agent-incentive/services/roleHistoryService";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { createSuccessResponse } from "@/lib/errors/error-handler";

/**
 * GET /api/admin/agent-incentive/role
 * Get agent's current role or role history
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
    const adminId = searchParams.get("admin_id");
    const history = searchParams.get("history");

    if (!adminId) {
      return NextResponse.json(
        { error: "admin_id is required" },
        { status: 400 },
      );
    }

    if (history === "true") {
      const roleHistory = await getAgentRoleHistory(adminId);
      return NextResponse.json({ success: true, data: roleHistory });
    }

    const currentRole = await getCurrentAgentRole(adminId);
    return NextResponse.json({ success: true, data: currentRole });
  } catch (error: any) {
    console.error("Error fetching agent role:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/admin/agent-incentive/role
 * Assign a new role to an agent
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { admin_id, agent_type, config_id } = body;

    if (!admin_id || !agent_type) {
      return NextResponse.json(
        { error: "admin_id and agent_type are required" },
        { status: 400 },
      );
    }

    const changed_by = (session?.user as any)?._id || admin_id;

    const roleHistory = await assignAgentRole(
      admin_id,
      agent_type,
      changed_by,
      config_id,
    );

    return NextResponse.json({
      success: true,
      message: "Role assigned successfully",
      data: roleHistory,
    });
  } catch (error: any) {
    console.error("Error assigning agent role:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/admin/agent-incentive/role
 * Deactivate agent's current role
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const adminId = searchParams.get("admin_id");

    if (!adminId) {
      return NextResponse.json(
        { error: "admin_id is required" },
        { status: 400 },
      );
    }

    const success = await deactivateAgentRole(adminId);

    if (!success) {
      return NextResponse.json(
        { error: "No active role found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      message: "Role deactivated successfully",
    });
  } catch (error: any) {
    console.error("Error deactivating agent role:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}
