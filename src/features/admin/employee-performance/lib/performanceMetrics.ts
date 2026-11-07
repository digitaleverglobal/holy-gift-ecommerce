/**
 * Pure calculations for the employee performance report, shared by the table
 * and the download so both always show the same numbers.
 */

export interface StatusTally {
  count: number;
  amount: number;
}

/** Order-status slug → orders and their grand total. */
export type StatusBreakdown = Record<string, StatusTally>;

// Status categories (registry acts_as) that count as an outcome
const SUCCESS_CATEGORIES = ["completed", "delivered", "hand_delivery_completed"];
const RETURN_CATEGORIES = ["returned", "partially_returned", "pending_return"];

const BD_OFFSET = "+06:00";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Order-date range for "YYYY-MM-DD" days in Bangladesh time. Orders count by
 * the day they were created, so a day runs 00:00 to 23:59:59.999 in Dhaka
 * whatever time zone the server runs in.
 */
export function bangladeshDayRange(
  startDate?: string,
  endDate?: string,
): { $gte?: Date; $lte?: Date } | undefined {
  const range: { $gte?: Date; $lte?: Date } = {};
  if (startDate && DAY.test(startDate)) {
    range.$gte = new Date(`${startDate}T00:00:00.000${BD_OFFSET}`);
  }
  if (endDate && DAY.test(endDate)) {
    range.$lte = new Date(`${endDate}T23:59:59.999${BD_OFFSET}`);
  }
  return range.$gte || range.$lte ? range : undefined;
}

const percent = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 10000) / 100 : 0;

export interface PerformanceRates {
  totalAssigned: number;
  /** Completed ÷ total assigned (the report's long-standing definition). */
  performancePercentage: number;
  successOrders: number;
  returnOrders: number;
  /** Returns ÷ (successful + returned): the share of finished orders that came back. */
  returnPercentage: number;
}

/**
 * @param actsAs - resolves a status slug to its registry category, so custom
 * statuses count as the built-in they act as
 */
export function computePerformanceRates(
  breakdown: StatusBreakdown,
  actsAs: (slug: string) => string,
): PerformanceRates {
  let totalAssigned = 0;
  let successOrders = 0;
  let returnOrders = 0;
  for (const [slug, { count }] of Object.entries(breakdown)) {
    totalAssigned += count;
    const category = actsAs(slug);
    if (SUCCESS_CATEGORIES.includes(category)) successOrders += count;
    if (RETURN_CATEGORIES.includes(category)) returnOrders += count;
  }
  return {
    totalAssigned,
    performancePercentage: percent(breakdown.completed?.count ?? 0, totalAssigned),
    successOrders,
    returnOrders,
    returnPercentage: percent(returnOrders, successOrders + returnOrders),
  };
}

/**
 * Which employees the report covers: everyone, only the chosen ones, or
 * everyone except the chosen ones.
 */
export function selectEmployeeIds(
  allIds: string[],
  include: string[],
  exclude: string[],
): string[] {
  const included = include.length ? allIds.filter((id) => include.includes(id)) : allIds;
  return included.filter((id) => !exclude.includes(id));
}

/** "a,b, c" → ["a", "b", "c"] */
export function parseIdList(value?: string | null): string[] {
  return (value ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}
