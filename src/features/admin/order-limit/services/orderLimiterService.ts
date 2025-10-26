import { IOrderLimiterSettings } from "../types/orderLimitTypes";

export interface OrderLimiterResponse {
  success: boolean;
  data?: IOrderLimiterSettings;
  message?: string;
}

export interface UpdateOrderLimiterResponse {
  success: boolean;
  data?: {
    message: string;
    settings: IOrderLimiterSettings;
  };
  message?: string;
}

export class OrderLimiterService {
  private static baseUrl = "/api/admin/order-limiter";

  /**
   * Fetch order limiter settings
   */
  static async getSettings(): Promise<OrderLimiterResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error fetching order limiter settings:", error);
      throw new Error("Failed to fetch order limiter settings");
    }
  }

  /**
   * Update order limiter settings
   */
  static async updateSettings(
    settings: Partial<IOrderLimiterSettings>
  ): Promise<UpdateOrderLimiterResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`
        );
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error("Error updating order limiter settings:", error);
      throw error;
    }
  }

  /**
   * Get formatted time for display
   */
  static formatTimeLimit(minutes: number): string {
    if (minutes < 60) {
      return `${minutes} minute${minutes > 1 ? "s" : ""}`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (remainingMinutes === 0) {
      return `${hours} hour${hours > 1 ? "s" : ""}`;
    }

    return `${hours}h ${remainingMinutes}m`;
  }

  /**
   * Validate settings before submission
   */
  static validateSettings(settings: Partial<IOrderLimiterSettings>): string[] {
    const errors: string[] = [];

    if (
      settings.time_limit_minutes !== undefined &&
      settings.time_limit_minutes < 1
    ) {
      errors.push("Time limit must be at least 1 minute");
    }

    if (settings.maximum_orders !== undefined && settings.maximum_orders < 1) {
      errors.push("Maximum orders must be at least 1");
    }

    if (
      settings.minimum_success_rate !== undefined &&
      (settings.minimum_success_rate < 0 || settings.minimum_success_rate > 100)
    ) {
      errors.push("Minimum success rate must be between 0 and 100");
    }

    if (settings.custom_message && settings.custom_message.length > 500) {
      errors.push("Custom message cannot exceed 500 characters");
    }

    if (
      settings.success_rate_failure_message &&
      settings.success_rate_failure_message.length > 500
    ) {
      errors.push("Success rate failure message cannot exceed 500 characters");
    }

    // At least one check method should be enabled if order limiter is enabled
    if (
      settings.enable_order_limiter &&
      !settings.check_by_device_id &&
      !settings.check_by_ip_address &&
      !settings.check_by_phone_number
    ) {
      errors.push(
        "At least one check method must be enabled when order limiter is active"
      );
    }

    return errors;
  }
}
