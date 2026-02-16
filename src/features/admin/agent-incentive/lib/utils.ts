import { AgentType } from "../types/agent.types";

/**
 * Format currency
 */
export function formatCurrency(amount: number | undefined | null): string {
  const value = amount ?? 0;
  return `৳${value.toLocaleString("en-BD", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Format percentage
 */
export function formatPercentage(value: number): string {
  return `${value.toFixed(2)}%`;
}

/**
 * Get agent type label
 */
export function getAgentTypeLabel(type: AgentType): string {
  return type === "CS" ? "CS Agent" : "TS Agent";
}

/**
 * Get month name
 */
export function getMonthName(month: number): string {
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  return months[month - 1] || "";
}

/**
 * Format date range
 */
export function formatDateRange(startDate: Date, endDate: Date): string {
  const options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
  };
  const start = startDate.toLocaleDateString("en-US", options);
  const end = endDate.toLocaleDateString("en-US", options);
  return `${start} - ${end}`;
}

/**
 * Validate month and year
 */
export function validateMonthYear(month: number, year: number): boolean {
  if (month < 1 || month > 12) return false;
  if (year < 2020 || year > new Date().getFullYear() + 1) return false;
  return true;
}

/**
 * Get current month and year
 */
export function getCurrentMonthYear(): { month: number; year: number } {
  const now = new Date();
  return {
    month: now.getMonth() + 1,
    year: now.getFullYear(),
  };
}
