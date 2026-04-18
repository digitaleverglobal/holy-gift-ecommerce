import { DashboardApiResponse } from "../types/dashboard.types";

export class DashboardService {
  /**
   * Fetch dashboard statistics
   */
  static async fetchDashboardStats(
    dateFrom?: Date,
    dateTo?: Date
  ): Promise<DashboardApiResponse> {
    try {
      // Build URL with date parameters if provided
      let url = "/api/admin/dashboard/stats";
      const searchParams = new URLSearchParams();

      if (dateFrom) {
        searchParams.append("dateFrom", dateFrom.toISOString());
      }
      if (dateTo) {
        searchParams.append("dateTo", dateTo.toISOString());
      }

      if (searchParams.toString()) {
        url += `?${searchParams.toString()}`;
      }

      // Use fetch directly to avoid any base URL issues
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error: any) {
      throw new Error(error.message || "Failed to fetch dashboard statistics");
    }
  }

  /**
   * Format currency for display
   */
  static formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-BD", {
      style: "currency",
      currency: "BDT",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  /**
   * Format number for display
   */
  static formatNumber(num: number): string {
    return new Intl.NumberFormat("en-US").format(num);
  }

  /**
   * Format percentage for display
   */
  static formatPercentage(percentage: number): string {
    return `${percentage.toFixed(1)}%`;
  }

  /**
   * Calculate trend direction
   */
  static getTrendDirection(trend: number): boolean {
    return trend >= 0;
  }

  /**
   * Get trend color class
   */
  static getTrendColorClass(trend: number): string {
    return trend >= 0 ? "text-green-600" : "text-red-600";
  }
}
