import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import {
  saveManualIncentiveHistory,
  getManualIncentiveHistory,
  deleteManualIncentiveHistory,
} from "@/features/admin/agent-incentive/services/manualIncentiveService";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { createSuccessResponse } from "@/lib/errors/error-handler";

/**
 * GET /api/admin/agent-incentive/manual-incentive
 * Get manual incentive history with pagination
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
    const admin_id = searchParams.get("admin_id") || undefined;
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const result = await getManualIncentiveHistory({ admin_id, page, limit });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("Error fetching manual incentive history:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/admin/agent-incentive/manual-incentive
 * Save a multi-config manual incentive report
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { admin_id, date_from, date_to, basic_salary, entries, note } = body;

    // Validation
    if (!admin_id || !date_from || !date_to) {
      return NextResponse.json(
        { error: "admin_id, date_from, and date_to are required" },
        { status: 400 },
      );
    }

    if (!Array.isArray(entries) || entries.length === 0) {
      return NextResponse.json(
        { error: "At least one config entry is required" },
        { status: 400 },
      );
    }

    if (basic_salary == null || Number(basic_salary) < 0) {
      return NextResponse.json(
        { error: "basic_salary is required and must be non-negative" },
        { status: 400 },
      );
    }

    const created_by = (session.user as any)?.id || (session.user as any)?._id;
    if (!created_by) {
      return NextResponse.json(
        { error: "Could not determine current user" },
        { status: 400 },
      );
    }

    const normalizedEntries = entries.map((e: any) => ({
      date_from: e.date_from,
      date_to: e.date_to,
      config_id: e.config_id,
      total_orders: Number(e.total_orders),
      total_sales_amount: Number(e.total_sales_amount),
      return_count: Number(e.return_count),
    }));

    const history = await saveManualIncentiveHistory({
      admin_id,
      created_by,
      date_from,
      date_to,
      basic_salary: Number(basic_salary),
      entries: normalizedEntries,
      note,
    });

    return NextResponse.json({
      success: true,
      message: "Manual incentive report saved successfully",
      data: history,
    });
  } catch (error: any) {
    console.error("Error saving manual incentive:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/admin/agent-incentive/manual-incentive
 * Delete a manual incentive history record
 */
export async function DELETE(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    const deleted = await deleteManualIncentiveHistory(id);
    if (!deleted) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Record deleted successfully",
    });
  } catch (error: any) {
    console.error("Error deleting manual incentive:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}
