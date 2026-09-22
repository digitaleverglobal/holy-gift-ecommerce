import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { IncompleteOrderModel } from "@/features/admin/orders/schema/incompleteOrderSchema";
import { AdminModel } from "@/database/models";
import { getToken } from "next-auth/jwt";
import { env } from "@/config";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { checkUserPermission } from "@/lib/permissions/checkPermission";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

// ═══════════════════════════════════════════════════════════════
// EMPLOYEE ASSIGNMENT SUMMARY — how many Incomplete Orders are
// unassigned, and how many each employee currently has.
// ═══════════════════════════════════════════════════════════════
// Restricted to whoever can already see every Incomplete Order
// (superadmin/masteradmin, or INCOMPLETE_ORDER_VIEW_ALL) - revealing "who
// has how many" is the same visibility boundary as seeing the orders
// themselves.

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();

    const token = await getToken({
      req: req as any,
      secret: env.NEXTAUTH_SECRET,
    });

    if (!token || !token.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (await isSafeModeActive()) {
      return createSuccessResponse({ unassigned: 0, employees: [], total: 0 });
    }

    const currentUser = token.user as any;

    const viewPermissionCheck = await checkUserPermission(
      currentUser._id,
      PERMISSIONS.INCOMPLETE_ORDER.VIEW,
    );
    if (!viewPermissionCheck.hasPermission) {
      throw new AuthorizationError(
        "You do not have permission to view incomplete orders",
      );
    }

    const isSuperAdmin =
      currentUser.role === "superadmin" || currentUser.role === "masteradmin";
    const viewAllCheck = isSuperAdmin
      ? null
      : await checkUserPermission(
          currentUser._id,
          PERMISSIONS.INCOMPLETE_ORDER.VIEW_ALL,
        );
    const canViewAll = isSuperAdmin || !!viewAllCheck?.hasPermission;

    // This summary is only meaningful (and only safe to expose) to someone
    // who can already see incomplete orders assigned to other employees.
    if (!canViewAll) {
      throw new AuthorizationError(
        "You do not have permission to view the employee assignment summary",
      );
    }

    const url = new URL(req.url);
    const params = url.searchParams;

    // Mirrors the list route's date/status filter so the breakdown reflects
    // whatever the page is currently showing.
    const filter: any = {};

    const from = params.get("from");
    const to = params.get("to");
    if (from || to) {
      filter.createdAt = {};
      if (from) {
        const fromDate = new Date(from);
        if (!isNaN(fromDate.getTime())) filter.createdAt.$gte = fromDate;
      }
      if (to) {
        const toDate = new Date(to);
        if (!isNaN(toDate.getTime())) {
          toDate.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = toDate;
        }
      }
    }

    const status = params.get("status");
    if (status && status.toLowerCase() !== "all") {
      filter.status = { $regex: new RegExp(`^${status}$`, "i") };
    } else {
      // Same default as the list route: a "confirm" row is a leftover from
      // a previous design (confirming now deletes the record entirely).
      filter.status = { $ne: "confirm" };
    }

    const grouped = await IncompleteOrderModel.aggregate([
      { $match: filter },
      {
        $group: {
          _id: "$assign_to",
          count: { $sum: 1 },
        },
      },
    ]);

    let unassigned = 0;
    const employeeCounts: { employeeId: string; count: number }[] = [];

    for (const row of grouped) {
      if (!row._id) {
        unassigned += row.count;
      } else {
        employeeCounts.push({
          employeeId: row._id.toString(),
          count: row.count,
        });
      }
    }

    const employeeIds = employeeCounts.map((e) => e.employeeId);
    const admins = employeeIds.length
      ? await AdminModel.find({ _id: { $in: employeeIds } })
          .select("_id name email")
          .lean()
      : [];
    const adminMap = new Map(
      admins.map((a: any) => [a._id.toString(), a]),
    );

    const employees = employeeCounts
      .map((e) => {
        const admin = adminMap.get(e.employeeId) as any;
        return {
          id: e.employeeId,
          name: admin?.name || "Unknown Employee",
          email: admin?.email || "",
          count: e.count,
        };
      })
      .sort((a, b) => b.count - a.count);

    const total =
      unassigned + employees.reduce((sum, e) => sum + e.count, 0);

    return createSuccessResponse({ unassigned, employees, total });
  } catch (error) {
    return handleApiError(error);
  }
}
