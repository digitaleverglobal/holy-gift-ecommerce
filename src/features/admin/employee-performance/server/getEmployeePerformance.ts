import { connectToDatabase } from "@/database/db";
import {
  AdminModel,
  OrderModel,
  ensureModelsRegistered,
} from "@/database/models";
import { z } from "zod";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  getOrderStatusSnapshot,
  resolveStatusFromSnapshot,
} from "@/features/admin/generalSettings/orderStatus/lib/orderStatusRegistry";
import {
  bangladeshDayRange,
  computePerformanceRates,
  parseIdList,
  selectEmployeeIds,
  type StatusBreakdown,
} from "../lib/performanceMetrics";
import type { ReportStatusColumn } from "../types/employee-performance.types";

const objectId = /^[a-f0-9]{24}$/i;

// Validation schema for query parameters
const employeePerformanceQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  // Up to 1000 so the download gets every employee in one request
  limit: z.coerce.number().min(1).max(1000).default(10),
  sort: z.string().default("performancePercentage"),
  order: z.enum(["asc", "desc"]).default("desc"),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  employeeId: z.string().optional(),
  // Comma-separated: report only these, or everyone except these
  employeeIds: z.string().optional(),
  excludeEmployeeIds: z.string().optional(),
  performanceRange: z.string().optional(),
  // Comma-separated order status slugs: show only these status columns and
  // only employees holding at least one order in them
  orderStatus: z.string().optional(),
});

const tallyOf = (breakdown: StatusBreakdown, slug: string) =>
  breakdown[slug] ?? { count: 0, amount: 0 };

export async function getEmployeePerformance(searchParams: URLSearchParams) {
  await connectToDatabase();
  await ensureModelsRegistered();
  // Safe mode check - return empty data if active
  if (await isSafeModeActive()) {
    return [];
  }

  // Parse and validate query parameters
  const queryParams = Object.fromEntries(searchParams.entries());
  const validatedParams = employeePerformanceQuerySchema.parse(queryParams);

  const {
    page,
    limit,
    sort,
    order,
    startDate,
    endDate,
    employeeId,
    employeeIds,
    excludeEmployeeIds,
    performanceRange,
    orderStatus,
  } = validatedParams;

  const statusFilter = new Set(
    (orderStatus || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s && s !== "all"),
  );

  // Orders count by order date, in Bangladesh time
  const dateFilter = bangladeshDayRange(startDate, endDate);

  // Employees are admins with role "admin"
  const employees = await AdminModel.find({ role: "admin", isActive: true })
    .select("name email phone image role createdAt")
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        name?: string;
        email: string;
        phone?: string;
        image?: string;
        role: string;
      }>
    >();

  const include = [
    ...parseIdList(employeeIds),
    ...(employeeId ? [employeeId] : []),
  ].filter((id) => objectId.test(id));
  const exclude = parseIdList(excludeEmployeeIds).filter((id) =>
    objectId.test(id),
  );
  const selectedIds = new Set(
    selectEmployeeIds(
      employees.map((e) => e._id.toString()),
      include,
      exclude,
    ),
  );
  const selectedEmployees = employees.filter((e) =>
    selectedIds.has(e._id.toString()),
  );

  const snapshot = await getOrderStatusSnapshot();

  if (selectedEmployees.length === 0) {
    return {
      employees: [],
      statuses: snapshot.statuses
        .filter((s) => s.isActive)
        .map(toColumn),
      pagination: {
        page: 1,
        limit,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      },
    };
  }

  // One row per employee and status: every status counts, custom ones included
  const rows = await OrderModel.aggregate<{
    _id: { employee: mongoose.Types.ObjectId; status: string | null };
    count: number;
    amount: number;
    lastOrderDate: Date;
  }>([
    {
      $match: {
        assigned_to: { $in: selectedEmployees.map((e) => e._id) },
        ...(dateFilter && { createdAt: dateFilter }),
      },
    },
    {
      $group: {
        _id: { employee: "$assigned_to", status: "$order_status" },
        count: { $sum: 1 },
        amount: { $sum: { $ifNull: ["$grand_total", 0] } },
        lastOrderDate: { $max: "$createdAt" },
      },
    },
  ]).option({ maxTimeMS: 25_000 });

  const breakdowns = new Map<string, StatusBreakdown>();
  const lastOrderDates = new Map<string, Date>();
  const statusesSeen = new Set<string>();
  for (const row of rows) {
    const id = row._id.employee.toString();
    const status = row._id.status || "unknown";
    statusesSeen.add(status);
    const breakdown = breakdowns.get(id) ?? {};
    breakdown[status] = { count: row.count, amount: row.amount };
    breakdowns.set(id, breakdown);
    const last = lastOrderDates.get(id);
    if (!last || row.lastOrderDate > last) {
      lastOrderDates.set(id, row.lastOrderDate);
    }
  }

  const actsAs = (slug: string) =>
    resolveStatusFromSnapshot(snapshot, slug).actsAs;

  const employeePerformanceData = selectedEmployees.map((employee) => {
    const id = employee._id.toString();
    const breakdown = breakdowns.get(id) ?? {};
    const rates = computePerformanceRates(breakdown, actsAs);
    const totalOrderAmount = Object.values(breakdown).reduce(
      (sum, t) => sum + t.amount,
      0,
    );
    const returned = tallyOf(breakdown, "returned").count;
    const partiallyReturned = tallyOf(breakdown, "partially_returned").count;

    return {
      _id: id,
      employee: {
        _id: id,
        name: employee.name || "",
        email: employee.email,
        phone: employee.phone,
        image: employee.image,
        role: employee.role,
      },
      // Every status, keyed by slug
      statusCounts: breakdown,
      totalAssigned: rates.totalAssigned,
      totalAssignedAmount: totalOrderAmount,
      // Kept for existing readers of this response
      completedOrders: tallyOf(breakdown, "completed").count,
      completedAmount: tallyOf(breakdown, "completed").amount,
      deliveredOrders: tallyOf(breakdown, "delivered").count,
      deliveredAmount: tallyOf(breakdown, "delivered").amount,
      cancelledOrders: tallyOf(breakdown, "cancelled").count,
      cancelledAmount: tallyOf(breakdown, "cancelled").amount,
      pendingOrders: tallyOf(breakdown, "pending").count,
      pendingAmount: tallyOf(breakdown, "pending").amount,
      processingOrders: tallyOf(breakdown, "processing").count,
      inCourierOrders: tallyOf(breakdown, "in_courier").count,
      returnedOrders: returned + partiallyReturned,
      otherStatusOrders: 0,
      successOrders: rates.successOrders,
      returnOrders: rates.returnOrders,
      performancePercentage: rates.performancePercentage,
      returnPercentage: rates.returnPercentage,
      totalOrderAmount,
      lastActiveDate: lastOrderDates.get(id) ?? null,
    };
  });

  // Apply performance range filter
  let filteredData = employeePerformanceData;
  if (performanceRange && performanceRange !== "all") {
    const [min, max] = performanceRange.split("-").map(Number);
    filteredData = employeePerformanceData.filter((employee) => {
      const percentage = employee.performancePercentage;
      // For all ranges, use inclusive boundaries
      return percentage >= min && percentage <= max;
    });
  }

  // Apply order status filter. Rates (performance/return %) stay computed
  // over all of the employee's orders - only who is listed changes.
  if (statusFilter.size > 0) {
    filteredData = filteredData.filter((employee) =>
      [...statusFilter].some(
        (slug) => (employee.statusCounts[slug]?.count ?? 0) > 0,
      ),
    );
  }

  // Sort the data
  filteredData.sort((a, b) => {
    let aValue: string | number;
    let bValue: string | number;

    switch (sort) {
      case "name":
        aValue = a.employee.name || "";
        bValue = b.employee.name || "";
        break;
      case "totalAssigned":
        aValue = a.totalAssigned;
        bValue = b.totalAssigned;
        break;
      case "completedOrders":
        aValue = a.completedOrders;
        bValue = b.completedOrders;
        break;
      case "returnPercentage":
        aValue = a.returnPercentage;
        bValue = b.returnPercentage;
        break;
      case "performancePercentage":
      default:
        aValue = a.performancePercentage;
        bValue = b.performancePercentage;
        break;
    }

    if (order === "asc") {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  // Columns: every active status in registry order, plus any other status
  // these orders hold (inactive customs, legacy values)
  let columns: ReportStatusColumn[] = snapshot.statuses
    .filter((s) => s.isActive || statusesSeen.has(s.slug))
    .map(toColumn);
  for (const slug of statusesSeen) {
    if (!columns.some((c) => c.slug === slug)) {
      columns.push(toColumn(resolveStatusFromSnapshot(snapshot, slug)));
    }
  }
  // With a status filter, show just the selected status columns
  if (statusFilter.size > 0) {
    columns = columns.filter((c) => statusFilter.has(c.slug));
  }

  // Pagination
  const total = filteredData.length;
  const totalPages = Math.ceil(total / limit);
  const offset = (page - 1) * limit;
  const paginatedData = filteredData.slice(offset, offset + limit);

  const pagination = {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };

  return {
    employees: paginatedData,
    statuses: columns,
    pagination,
  };
}

function toColumn(status: {
  slug: string;
  label: string;
  bgColor: string;
  textColor: string;
}): ReportStatusColumn {
  return {
    slug: status.slug,
    label: status.label,
    bgColor: status.bgColor,
    textColor: status.textColor,
  };
}
