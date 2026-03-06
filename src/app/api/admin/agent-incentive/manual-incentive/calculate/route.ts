import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import { calculateMultiConfigIncentive } from "@/features/admin/agent-incentive/services/manualIncentiveService";

/**
 * POST /api/admin/agent-incentive/manual-incentive/calculate
 * Calculate multi-config manual incentive (preview, no DB save)
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { entries, basic_salary } = body;

    if (!Array.isArray(entries) || entries.length === 0) {
      return NextResponse.json(
        { error: "At least one entry is required" },
        { status: 400 },
      );
    }

    if (basic_salary == null || Number(basic_salary) < 0) {
      return NextResponse.json(
        { error: "basic_salary is required and must be non-negative" },
        { status: 400 },
      );
    }

    // Validate each entry
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e.config_id || !e.date_from || !e.date_to) {
        return NextResponse.json(
          {
            error: `Entry ${i + 1}: config_id, date_from, and date_to are required`,
          },
          { status: 400 },
        );
      }
      if (
        e.total_orders == null ||
        e.total_sales_amount == null ||
        e.return_count == null
      ) {
        return NextResponse.json(
          {
            error: `Entry ${i + 1}: total_orders, total_sales_amount, and return_count are required`,
          },
          { status: 400 },
        );
      }
    }

    const normalizedEntries = entries.map((e: any) => ({
      date_from: e.date_from,
      date_to: e.date_to,
      config_id: e.config_id,
      total_orders: Number(e.total_orders),
      total_sales_amount: Number(e.total_sales_amount),
      return_count: Number(e.return_count),
    }));

    const result = await calculateMultiConfigIncentive(
      normalizedEntries,
      Number(basic_salary),
    );

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error("Error calculating manual incentive:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}
