import axios from "axios";
import { connectToDatabase } from "@/database/db";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";

// Steadfast API types
export interface SteadfastOrderRequest {
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  alternative_phone?: string;
  recipient_email?: string;
  recipient_address: string;
  cod_amount: number;
  note?: string;
  item_description?: string;
  total_lot?: number;
  delivery_type?: 0 | 1; // 0 = home delivery, 1 = hub pickup
}

export interface SteadfastConsignment {
  consignment_id: number;
  invoice: string;
  tracking_code: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  status: string;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface SteadfastResponse {
  status: number;
  message: string;
  consignment?: SteadfastConsignment;
  errors?: Record<string, string[]>;
}

export class SteadfastService {
  // Note: packzy.com may be a white-label/reseller endpoint
  // If this doesn't work, try portal.steadfast.com.bd
  private static readonly BASE_URL = "https://portal.packzy.com/api/v1";
  private apiKey: string;
  private secretKey: string;

  constructor(apiKey: string, secretKey: string) {
    this.apiKey = apiKey;
    this.secretKey = secretKey;
  }

  /**
   * Get Steadfast delivery partner credentials from database
   * @param accountId - Optional specific account ID to use
   */
  static async getCredentials(accountId?: string): Promise<{
    apiKey: string;
    secretKey: string;
    accountId?: string;
    accountName?: string;
  }> {
    try {
      await connectToDatabase();

      console.log("Fetching Steadfast credentials...", { accountId });

      const steadfastPartner = await DeliveryPartnerModel.findOne({
        partner_code: "STEADFAST",
        is_active: true,
      });

      console.log("Steadfast partner found:", !!steadfastPartner);

      if (!steadfastPartner) {
        throw new Error("Steadfast delivery partner not found or inactive");
      }

      // If accountId is provided, use that specific account
      if (accountId) {
        console.log("Looking for account with ID:", accountId);
        console.log("Available accounts:", steadfastPartner.accounts.map((acc) => ({
          _id: acc._id.toString(),
          account_name: acc.account_name,
          is_active: acc.is_active,
        })));

        // Try to find by _id using mongoose's .id() method with type assertion
        // @ts-expect-error - Mongoose subdocument arrays have .id() method but TS doesn't recognize it
        let account = steadfastPartner.accounts.id(accountId);

        // If not found by .id(), try manually searching through accounts array
        if (!account) {
          account = steadfastPartner.accounts.find(
            (acc) => acc._id.toString() === accountId
          );
        }

        if (!account) {
          console.error(`Account ${accountId} not found. Available IDs:`, steadfastPartner.accounts.map((acc) => acc._id.toString()));
          throw new Error(`Steadfast account with ID ${accountId} not found`);
        }
        if (!account.is_active) {
          throw new Error(`Steadfast account "${account.account_name}" is not active`);
        }
        if (!account.api_key || !account.secret_key) {
          throw new Error(`Steadfast account "${account.account_name}" has incomplete credentials`);
        }

        console.log("Using specific Steadfast account:", account.account_name);

        return {
          apiKey: account.api_key.trim(),
          secretKey: account.secret_key.trim(),
          accountId: account._id.toString(),
          accountName: account.account_name,
        };
      }

      // Check if there are any active accounts in the accounts array
      const activeAccounts = steadfastPartner.accounts?.filter((acc) => acc.is_active) || [];

      if (activeAccounts.length > 0) {
        // Use the first active account
        const account = activeAccounts[0];
        console.log("Using first active Steadfast account:", account.account_name);

        return {
          apiKey: account.api_key!.trim(),
          secretKey: account.secret_key!.trim(),
          accountId: account._id.toString(),
          accountName: account.account_name,
        };
      }

      // Fallback to legacy credentials if no accounts configured
      console.log("No active accounts found, using legacy credentials");
      console.log("Steadfast credentials check:", {
        hasApiKey: !!steadfastPartner.api_key,
        hasSecretKey: !!steadfastPartner.secret_key,
        apiKeyLength: steadfastPartner.api_key?.length || 0,
        secretKeyLength: steadfastPartner.secret_key?.length || 0,
      });

      if (!steadfastPartner.api_key || !steadfastPartner.secret_key) {
        throw new Error("Steadfast API credentials not configured. Please add at least one active account.");
      }

      if (
        steadfastPartner.api_key.trim().length === 0 ||
        steadfastPartner.secret_key.trim().length === 0
      ) {
        throw new Error("Steadfast API credentials are empty");
      }

      return {
        apiKey: steadfastPartner.api_key.trim(),
        secretKey: steadfastPartner.secret_key.trim(),
      };
    } catch (error) {
      console.error("Error getting Steadfast credentials:", error);
      throw error;
    }
  }

  /**
   * Get all active Steadfast accounts
   */
  static async getActiveAccounts(): Promise<Array<{
    id: string;
    account_name: string;
    account_label?: string;
  }>> {
    try {
      await connectToDatabase();

      const steadfastPartner = await DeliveryPartnerModel.findOne({
        partner_code: "STEADFAST",
        is_active: true,
      });

      if (!steadfastPartner) {
        return [];
      }

      const activeAccounts = steadfastPartner.accounts
        ?.filter((acc) => acc.is_active)
        .map((acc) => ({
          id: acc._id.toString(),
          account_name: acc.account_name,
          account_label: acc.account_label,
        })) || [];

      return activeAccounts;
    } catch (error) {
      console.error("Error getting active Steadfast accounts:", error);
      return [];
    }
  }

  /**
   * Create a new instance with credentials from database
   * @param accountId - Optional specific account ID to use
   */
  static async getInstance(accountId?: string): Promise<SteadfastService> {
    const { apiKey, secretKey } = await SteadfastService.getCredentials(accountId);
    return new SteadfastService(apiKey, secretKey);
  }

  /**
   * Get authentication headers for Steadfast API
   */
  private getAuthHeaders(): Record<string, string> {
    // Try different authentication formats
    // Format 1: Direct API key and secret as separate headers
    return {
      "Api-Key": this.apiKey,
      "Secret-Key": this.secretKey,
      "Content-Type": "application/json",
    };
  }

  /**
   * Try different authentication header formats
   */
  private getAlternativeAuthHeaders(): Record<string, string>[] {
    return [
      // Format 1: Separate headers
      {
        "Api-Key": this.apiKey,
        "Secret-Key": this.secretKey,
        "Content-Type": "application/json",
      },
      // Format 2: Bearer token with colon
      {
        Authorization: `Bearer ${this.apiKey}:${this.secretKey}`,
        "Content-Type": "application/json",
      },
      // Format 3: Bearer token without colon (space separated)
      {
        Authorization: `Bearer ${this.apiKey} ${this.secretKey}`,
        "Content-Type": "application/json",
      },
      // Format 4: Basic auth
      {
        Authorization: `Basic ${Buffer.from(
          `${this.apiKey}:${this.secretKey}`
        ).toString("base64")}`,
        "Content-Type": "application/json",
      },
      // Format 5: Direct token
      {
        Authorization: `${this.apiKey}:${this.secretKey}`,
        "Content-Type": "application/json",
      },
    ];
  }

  /**
   * Sleep helper for retry delays
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Retry logic with exponential backoff
   */
  private async retryWithBackoff<T>(
    fn: () => Promise<T>,
    maxRetries: number = 2,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: any;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error: any) {
        lastError = error;

        // Don't retry on auth errors or validation errors
        if (
          error.response?.status === 401 ||
          error.response?.status === 400 ||
          error.response?.status === 422
        ) {
          throw error;
        }

        // Don't retry if this was the last attempt
        if (attempt === maxRetries) {
          break;
        }

        // Calculate delay with exponential backoff
        const delay = baseDelay * Math.pow(2, attempt);
        console.log(
          `Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms delay...`
        );
        await this.sleep(delay);
      }
    }

    throw lastError;
  }

  /**
   * Create order in Steadfast
   */
  async createOrder(
    orderData: SteadfastOrderRequest
  ): Promise<SteadfastResponse> {
    try {
      // Validate required fields
      this.validateOrderData(orderData);

      console.log("Steadfast API request:", {
        url: `${SteadfastService.BASE_URL}/create_order`,
        orderData,
        hasApiKey: !!this.apiKey,
        hasSecretKey: !!this.secretKey,
        apiKeyLength: this.apiKey?.length || 0,
        secretKeyLength: this.secretKey?.length || 0,
      });

      // Try different authentication methods
      const authFormats = this.getAlternativeAuthHeaders();

      for (let i = 0; i < authFormats.length; i++) {
        const headers = authFormats[i];

        console.log(`Trying auth format ${i + 1}:`, {
          headerKeys: Object.keys(headers),
          authHeader: headers.Authorization
            ? headers.Authorization.substring(0, 20) + "..."
            : "N/A",
          apiKeyHeader: headers["Api-Key"]
            ? headers["Api-Key"].substring(0, 10) + "..."
            : "N/A",
          secretKeyHeader: headers["Secret-Key"]
            ? headers["Secret-Key"].substring(0, 10) + "..."
            : "N/A",
        });

        try {
          // Use retry logic with exponential backoff for timeout resilience
          const response = await this.retryWithBackoff(
            async () => {
              return await axios.post<SteadfastResponse>(
                `${SteadfastService.BASE_URL}/create_order`,
                orderData,
                {
                  headers,
                  timeout: 60000, // 60 second timeout for bulk operations
                  maxRedirects: 5,
                }
              );
            },
            2, // Max 2 retries (total 3 attempts)
            2000 // Start with 2 second delay
          );

          console.log(`Success with auth format ${i + 1}`);
          return response.data;
        } catch (error: any) {
          console.log(
            `Auth format ${i + 1} failed:`,
            error.response?.status || error.message
          );

          // If this is not a 401 error, or if this is the last format, throw the error
          if (error.response?.status !== 401 || i === authFormats.length - 1) {
            throw error;
          }

          // Continue to next auth format for 401 errors
          continue;
        }
      }

      // This shouldn't be reached, but just in case
      throw new Error("All authentication formats failed");
    } catch (error: any) {
      console.error("Steadfast API error:", error);

      // Log additional error details
      if (error.response) {
        console.error("Steadfast API error response:", {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
          headers: error.response.headers,
        });
      }

      // Handle Axios errors
      if (error.response) {
        return {
          status: error.response.status,
          message: error.response.data?.message || "API request failed",
          errors: error.response.data?.errors,
        };
      }

      // Handle network/timeout errors
      if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
        return {
          status: 408,
          message: "Request timeout - please try again",
        };
      }

      return {
        status: 500,
        message: error.message || "Unknown error occurred",
      };
    }
  }

  /**
   * Validate order data before sending to Steadfast
   */
  private validateOrderData(orderData: SteadfastOrderRequest): void {
    const errors: string[] = [];

    // Required fields validation
    if (!orderData.invoice || orderData.invoice.trim().length === 0) {
      errors.push("Invoice is required");
    }

    if (
      !orderData.recipient_name ||
      orderData.recipient_name.trim().length === 0
    ) {
      errors.push("Recipient name is required");
    } else if (orderData.recipient_name.length > 100) {
      errors.push("Recipient name must be 100 characters or less");
    }

    if (
      !orderData.recipient_phone ||
      orderData.recipient_phone.trim().length === 0
    ) {
      errors.push("Recipient phone is required");
    } else if (!/^\d{11}$/.test(orderData.recipient_phone.replace(/\D/g, ""))) {
      errors.push("Recipient phone must be 11 digits");
    }

    if (
      orderData.alternative_phone &&
      !/^\d{11}$/.test(orderData.alternative_phone.replace(/\D/g, ""))
    ) {
      errors.push("Alternative phone must be 11 digits");
    }

    if (
      !orderData.recipient_address ||
      orderData.recipient_address.trim().length === 0
    ) {
      errors.push("Recipient address is required");
    } else if (orderData.recipient_address.length > 250) {
      errors.push("Recipient address must be 250 characters or less");
    }

    if (typeof orderData.cod_amount !== "number" || orderData.cod_amount < 0) {
      errors.push("COD amount must be a non-negative number");
    }

    // Optional field validation
    if (
      orderData.delivery_type !== undefined &&
      ![0, 1].includes(orderData.delivery_type)
    ) {
      errors.push("Delivery type must be 0 (home delivery) or 1 (hub pickup)");
    }

    // Alphanumeric validation for invoice
    if (orderData.invoice && !/^[a-zA-Z0-9_-]+$/.test(orderData.invoice)) {
      errors.push(
        "Invoice must contain only alphanumeric characters, underscores, and hyphens"
      );
    }

    if (errors.length > 0) {
      throw new Error(`Validation failed: ${errors.join(", ")}`);
    }
  }

  /**
   * Format phone number to ensure it's 11 digits
   */
  static formatPhone(phone: string): string {
    // Remove all non-digit characters
    const digits = phone.replace(/\D/g, "");

    // If starts with 880, remove country code
    if (digits.startsWith("880") && digits.length === 13) {
      return digits.substring(2);
    }

    // If starts with +880, remove country code
    if (digits.startsWith("88") && digits.length === 13) {
      return digits.substring(2);
    }

    // Return as is if already 11 digits
    return digits;
  }

  /**
   * Build Steadfast order request from order details
   */
  static buildOrderRequest(orderDetails: any): SteadfastOrderRequest {
    // Build address properly
    const addressParts = [
      orderDetails.shippingAddress?.address || "",
      orderDetails.shippingAddress?.district || "",
    ].filter((part) => part && part.trim());

    const fullAddress = addressParts.join(", ").trim();

    // Build item description
    const itemDescription =
      orderDetails.products && orderDetails.products.length > 0
        ? orderDetails.products
            .map((p: any) => `${p.name || "Product"} (${p.quantity || 1}x)`)
            .join(", ")
        : "Product items";

    return {
      invoice: orderDetails.invoiceId || orderDetails.id,
      recipient_name:
        orderDetails.shippingAddress?.name ||
        orderDetails.customer?.name ||
        "Customer",
      recipient_phone: SteadfastService.formatPhone(
        orderDetails.shippingAddress?.mobile ||
          orderDetails.customer?.phone ||
          ""
      ),
      alternative_phone: orderDetails.shippingAddress?.alternativeNumber
        ? SteadfastService.formatPhone(
            orderDetails.shippingAddress.alternativeNumber
          )
        : undefined,
      recipient_email:
        orderDetails.shippingAddress?.email ||
        orderDetails.customer?.email ||
        undefined,
      recipient_address: fullAddress || "Address not provided",
      cod_amount:
        orderDetails.orderSummary?.dueAmount || orderDetails.due_amount || 0,
      note:
        orderDetails.orderSummary?.orderNote || orderDetails.note || undefined,
      item_description: itemDescription,
      total_lot: orderDetails.products?.length || 1,
      delivery_type: 0, // Default to home delivery
    };
  }
}

export default SteadfastService;
