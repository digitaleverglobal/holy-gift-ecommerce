import { IOrderFormSettings } from "../types/orderFormSettingsTypes";

export interface OrderFormSettingsResponse {
  success: boolean;
  data?: IOrderFormSettings;
  message: string;
}

export interface UpdateOrderFormSettingsResponse {
  success: boolean;
  data: {
    message: string;
    settings: IOrderFormSettings;
  };
}

export class OrderFormSettingsService {
  private static baseUrl = "/api/admin/order-form-settings";

  /**
   * Get current order form settings
   */
  static async getSettings(): Promise<OrderFormSettingsResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`,
        );
      }

      return await response.json();
    } catch (error) {
      console.error("Error fetching order form settings:", error);
      throw error;
    }
  }

  /**
   * Update order form settings
   */
  static async updateSettings(
    settings: Partial<IOrderFormSettings>,
  ): Promise<UpdateOrderFormSettingsResponse> {
    try {
      const response = await fetch(this.baseUrl, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(settings),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(
          errorData.message || `HTTP error! status: ${response.status}`,
        );
      }

      return await response.json();
    } catch (error) {
      console.error("Error updating order form settings:", error);
      throw error;
    }
  }
}
