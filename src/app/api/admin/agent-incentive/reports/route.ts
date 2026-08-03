import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import {
  generateMonthlyReport,
  generateBulkMonthlyReports,
  generateDateRangeReport,
  generateBulkDateRangeReports,
  getMonthlyReport,
  getAgentReports,
  getDailySalesReport,
  getAllReportsForMonth,
} from "@/features/admin/agent-incentive/services/reportGenerationService";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { createSuccessResponse } from "@/lib/errors/error-handler";

/**
 * GET /api/admin/agent-incentive/reports
 * Get monthly reports or daily sales data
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
    const month = searchParams.get("month");
    const year = searchParams.get("year");
    const type = searchParams.get("type"); // 'monthly', 'daily', 'all'
    const date = searchParams.get("date");

    // Daily sales report
    if (type === "daily" && adminId && date) {
      const dailyReport = await getDailySalesReport(adminId, new Date(date));
      return NextResponse.json({ success: true, data: dailyReport });
    }

    // All reports for a specific month (all agents)
    if (type === "all" && month && year) {
      const reports = await getAllReportsForMonth(
        parseInt(month),
        parseInt(year),
      );
      return NextResponse.json({ success: true, data: reports });
    }

    // Single agent's monthly report
    if (adminId && month && year) {
      const report = await getMonthlyReport(
        adminId,
        parseInt(month),
        parseInt(year),
      );
      return NextResponse.json({ success: true, data: report });
    }

    // Agent's reports across multiple months
    if (adminId) {
      const startMonth = searchParams.get("start_month");
      const startYear = searchParams.get("start_year");
      const endMonth = searchParams.get("end_month");
      const endYear = searchParams.get("end_year");

      const reports = await getAgentReports(
        adminId,
        startMonth ? parseInt(startMonth) : undefined,
        startYear ? parseInt(startYear) : undefined,
        endMonth ? parseInt(endMonth) : undefined,
        endYear ? parseInt(endYear) : undefined,
      );
      return NextResponse.json({ success: true, data: reports });
    }

    return NextResponse.json(
      { error: "Invalid query parameters" },
      { status: 400 },
    );
  } catch (error: any) {
    console.error("Error fetching reports:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/admin/agent-incentive/reports
 * Generate monthly report(s) or date-range report(s)
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { admin_id, month, year, bulk, from_date, to_date } = body;

    // Date-range based report generation
    if (from_date && to_date) {
      const fromDate = new Date(from_date);
      fromDate.setHours(0, 0, 0, 0);
      const toDate = new Date(to_date);
      toDate.setHours(23, 59, 59, 999);

      if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
        return NextResponse.json(
          { error: "Invalid date format" },
          { status: 400 },
        );
      }

      if (fromDate > toDate) {
        return NextResponse.json(
          { error: "from_date must be before to_date" },
          { status: 400 },
        );
      }

      // Single agent date-range report
      if (admin_id && admin_id !== "__all__") {
        const report = await generateDateRangeReport(
          admin_id,
          fromDate,
          toDate,
        );
        return NextResponse.json({
          success: true,
          message: "Date range report generated successfully",
          data: [report],
        });
      }

      // Bulk date-range report for all agents
      const reports = await generateBulkDateRangeReports(fromDate, toDate);
      return NextResponse.json({
        success: true,
        message: `Generated ${reports.length} date range reports`,
        data: reports,
      });
    }

    // Legacy month/year based generation
    if (!month || !year) {
      return NextResponse.json(
        { error: "month/year or from_date/to_date are required" },
        { status: 400 },
      );
    }

    // Generate bulk reports for all active agents
    if (bulk === true) {
      const reports = await generateBulkMonthlyReports(
        parseInt(month),
        parseInt(year),
      );
      return NextResponse.json({
        success: true,
        message: `Generated ${reports.length} reports successfully`,
        data: reports,
      });
    }

    // Generate single agent report
    if (!admin_id) {
      return NextResponse.json(
        { error: "admin_id is required for single report generation" },
        { status: 400 },
      );
    }

    const report = await generateMonthlyReport(
      admin_id,
      parseInt(month),
      parseInt(year),
    );

    return NextResponse.json({
      success: true,
      message: "Report generated successfully",
      data: report,
    });
  } catch (error: any) {
    console.error("Error generating report:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}
