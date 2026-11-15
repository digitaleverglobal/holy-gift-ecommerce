import type {
  EmployeePerformance,
  ReportStatusColumn,
} from "../types/employee-performance.types";
import { computePerformanceRates, type StatusBreakdown } from "./performanceMetrics";

type Row = Record<string, string | number>;

/**
 * Spreadsheet rows for the employee performance download: one row per
 * employee with every status (count and amount), the rates, and a totals row.
 * The totals row recomputes the rates from the summed counts rather than
 * averaging percentages, which would weight a 1-order employee like a
 * 500-order one.
 *
 * @param actsAs - status slug → registry category, for the totals' rates
 */
export function buildPerformanceExportRows(
  employees: EmployeePerformance[],
  statuses: ReportStatusColumn[],
  actsAs: (slug: string) => string,
): Row[] {
  const totals: StatusBreakdown = {};

  const rows: Row[] = employees.map((e) => {
    const row: Row = {
      Employee: e.employee.name || "",
      Email: e.employee.email || "",
      Phone: e.employee.phone || "",
      "Total Orders": e.totalAssigned,
      "Total Amount": e.totalOrderAmount,
    };
    for (const status of statuses) {
      const tally = e.statusCounts?.[status.slug] ?? { count: 0, amount: 0 };
      row[status.label] = tally.count;
      row[`${status.label} Amount`] = tally.amount;
      const sum = totals[status.slug] ?? { count: 0, amount: 0 };
      totals[status.slug] = {
        count: sum.count + tally.count,
        amount: sum.amount + tally.amount,
      };
    }
    row["Successful Orders"] = e.successOrders ?? 0;
    row["Returned Orders"] = e.returnOrders ?? 0;
    row["Performance %"] = e.performancePercentage;
    row["Return %"] = e.returnPercentage ?? 0;
    return row;
  });

  if (rows.length > 1) {
    const rates = computePerformanceRates(totals, actsAs);
    const total: Row = {
      Employee: "TOTAL",
      Email: "",
      Phone: "",
      "Total Orders": rates.totalAssigned,
      "Total Amount": employees.reduce((sum, e) => sum + e.totalOrderAmount, 0),
    };
    for (const status of statuses) {
      total[status.label] = totals[status.slug]?.count ?? 0;
      total[`${status.label} Amount`] = totals[status.slug]?.amount ?? 0;
    }
    total["Successful Orders"] = rates.successOrders;
    total["Returned Orders"] = rates.returnOrders;
    total["Performance %"] = rates.performancePercentage;
    total["Return %"] = rates.returnPercentage;
    rows.push(total);
  }

  return rows;
}
