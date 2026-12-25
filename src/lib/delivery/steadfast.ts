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
  // Public tracking page; its token differs from tracking_code
  tracking_link?: string;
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

/** Response of GET /get_status/data/{consignment_id} (status check API). */
export interface SteadfastStatusResponse {
  status?: string;
  cod_amount?: number;
  delivery_charge?: number;
  updated_at?: string;
  message?: string;
}

export class SteadfastService {
  // Base URLs to try
  private static readonly BASE_URLS = [
    "https://portal.packzy.com/api/v1",  // Current/white-label
    "https://portal.steadfast.com.bd/api/v1",  // Official Steadfast BD
  ];
  private static readonly BASE_URL = "https://portal.packzy.com/api/v1";  // Default for now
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
   * The account a booking is sent with, for saving on the order. Mirrors
   * getCredentials: an explicit account wins, otherwise the first active one.
   * Orders must record this, never null, or later courier syncs cannot tell
   * which account owns the consignment.
   */
  static async resolveAccountId(accountId?: string): Promise<string | null> {
    if (accountId) return accountId;
    await connectToDatabase();
    const partner = await DeliveryPartnerModel.findOne({
      partner_code: "STEADFAST",
      is_active: true,
    });
    const first = partner?.accounts?.find((acc) => acc.is_active);
    return first ? first._id.toString() : null;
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
    baseDelay: number = 1000,
    shouldRetry?: (error: any) => boolean
  ): Promise<T> {
    let lastError: any;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error: any) {
        lastError = error;

        // Caller-specific rule (e.g. create_order retries only when no response
        // came back, so a 5xx that may already have created a consignment is
        // never re-sent).
        if (shouldRetry && !shouldRetry(error)) {
          throw error;
        }

        // Don't retry on auth/validation errors, or "not found" (another
        // account may own the consignment; retrying cannot change the answer).
        // Never retry 429: Steadfast locks the key out for an hour, and each
        // retry is another failure counted against it.
        if (
          error.response?.status === 429 ||
          error.response?.status === 401 ||
          error.response?.status === 400 ||
          error.response?.status === 404 ||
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
   * Current status of one consignment, used by the courier status sync for
   * orders whose webhook events never arrived. Mirrors the statuses the
   * Steadfast webhook delivers (pending, delivered, returned, ...).
   */
  async checkStatus(consignmentId: number | string): Promise<SteadfastStatusResponse> {
    // Documented status API: GET /status_by_cid/{id} →
    // { "status": 200, "delivery_status": "delivered" }. (`/get_status/data/`
    // answered 404 for every consignment.) The HTTP-style `status` is not the
    // parcel status; `delivery_status` is, and it uses the webhook's values.
    const response = await this.retryWithBackoff(async () =>
      axios.get<{ status?: number; delivery_status?: string; message?: string }>(
        `${SteadfastService.BASE_URL}/status_by_cid/${consignmentId}`,
        {
          headers: this.getAuthHeaders(),
          timeout: 30000,
          maxRedirects: 5,
        }
      )
    );
    const deliveryStatus = response.data?.delivery_status;
    if (!deliveryStatus) {
      throw new Error(
        response.data?.message || "Steadfast did not return a delivery status"
      );
    }
    // No event time or charge in this response; the sync falls back to now
    return { status: deliveryStatus, message: response.data?.message };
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
          // Retry only when no HTTP response came back (timeout / network drop).
          // A 5xx may mean Steadfast already created the consignment, so it is
          // reported as failed instead of re-sent (which would duplicate it).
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
            2000, // Start with 2 second delay
            (error) => !error.response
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
   * Create bulk orders in Steadfast (up to 500 orders at once)
   *
   * According to Steadfast documentation:
   * - Endpoint: /create_order/bulk-order
   * - Method: POST
   * - Headers: Api-Key, Secret-Key, Content-Type: application/json
   * - Payload: { "data": [ ...orders... ] }
   * - Max 500 orders per request
   *
   * IMPORTANT: This method only uses the documented format to avoid API blocking.
   * No retry on validation errors (4xx) to avoid abuse detection.
   */
  async createBulkOrders(
    ordersData: SteadfastOrderRequest[]
  ): Promise<{
    status: number;
    message: string;
    results: Array<{
      invoice: string;
      consignment_id: number | null;
      tracking_code: string | null;
      tracking_link?: string | null;
      status: "success" | "error";
      recipient_name?: string;
      recipient_address?: string;
      recipient_phone?: string;
      cod_amount?: string;
      note?: string | null;
    }>;
    validationErrors?: string[];  // NEW: Return validation details for debugging
  }> {
    try {
      // Validate bulk order constraints
      if (!ordersData || ordersData.length === 0) {
        return {
          status: 400,
          message: "No orders provided",
          results: [],
        };
      }

      if (ordersData.length > 500) {
        return {
          status: 400,
          message: "Maximum 500 orders allowed per bulk request",
          results: [],
        };
      }

      // Validate all orders before sending and collect detailed errors
      const validationErrors: string[] = [];
      const validOrders: SteadfastOrderRequest[] = [];

      ordersData.forEach((order, index) => {
        try {
          this.validateOrderData(order);
          validOrders.push(order);
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : "Unknown error";
          validationErrors.push(`Order ${index + 1} (${order.invoice}): ${errorMsg}`);
        }
      });

      // If any validation errors, return early with details
      if (validationErrors.length > 0) {
        console.error("❌ Steadfast bulk validation failed:", validationErrors);
        return {
          status: 400,
          message: `Validation failed for ${validationErrors.length} order(s). First error: ${validationErrors[0]}`,
          results: [],
          validationErrors,
        };
      }

      // Prepare payload according to Steadfast documentation
      // Use minimal required fields as shown in docs
      const minimalOrdersData = validOrders.map(order => ({
        invoice: order.invoice,
        recipient_name: order.recipient_name,
        recipient_address: order.recipient_address,
        recipient_phone: order.recipient_phone,
        cod_amount: order.cod_amount,
        note: order.note || '',
      }));

      const requestPayload = { data: minimalOrdersData };

      // Use only the documented authentication format
      const headers = this.getAuthHeaders();  // Api-Key, Secret-Key, Content-Type

      // Try both base URLs - bulk endpoint might not be available on all portals
      let lastError: any = null;

      for (const baseUrl of SteadfastService.BASE_URLS) {
        console.log(`📤 Steadfast Bulk API Request (trying ${baseUrl}):`, {
          url: `${baseUrl}/create_order/bulk-order`,
          orderCount: validOrders.length,
          payloadSize: JSON.stringify(requestPayload).length,
          sampleInvoices: validOrders.slice(0, 3).map(o => o.invoice),
          headers: {
            hasApiKey: !!headers['Api-Key'],
            apiKeyPrefix: headers['Api-Key'] ? headers['Api-Key'].substring(0, 8) + '...' : 'N/A',
            hasSecretKey: !!headers['Secret-Key'],
            secretKeyPrefix: headers['Secret-Key'] ? headers['Secret-Key'].substring(0, 8) + '...' : 'N/A',
          },
        });

        try {
          // Single attempt with retry ONLY for transient errors (timeout, 5xx)
          const response = await this.retryWithBackoff(
            async () => {
              return await axios.post<{
                status?: number;
                message?: string;
                data?: Array<{
                  invoice: string;
                  consignment_id: number | null;
                  tracking_code: string | null;
                  tracking_link?: string | null;
                  status: "success" | "error";
                  recipient_name?: string;
                  recipient_address?: string;
                  recipient_phone?: string;
                  cod_amount?: string;
                  note?: string | null;
                }>;
              }>(
                `${baseUrl}/create_order/bulk-order`,  // Use baseUrl from loop
                requestPayload,
                {
                  headers,
                  timeout: 120000, // 2 minute timeout for bulk operations
                  maxRedirects: 5,
                }
              );
            },
            1, // Max 1 retry (total 2 attempts) - reduced to avoid API blocking
            2000 // Start with 2 second delay
          );

          // Extract results from response
          console.log("🔍 RAW Steadfast Response Structure:", {
            responseType: typeof response.data,
            responseKeys: response.data ? Object.keys(response.data) : "null/undefined",
            responseIsArray: Array.isArray(response.data),
            fullResponse: JSON.stringify(response.data, null, 2),
          });

          const results = response.data?.data || response.data || [];

          console.log("📥 Steadfast Bulk API Response:", {
            status: response.status,
            resultsCount: Array.isArray(results) ? results.length : 0,
            successCount: Array.isArray(results) ? results.filter(r => r.status === 'success').length : 0,
            errorCount: Array.isArray(results) ? results.filter(r => r.status === 'error').length : 0,
            sampleResults: Array.isArray(results) ? results.slice(0, 3) : [],
          });

          if (!Array.isArray(results)) {
            console.error("❌ Unexpected response format from Steadfast:", response.data);
            lastError = { message: "Unexpected response format", response };
            console.log(`⚠️ Trying next base URL after unexpected format...`);
            continue;  // Try next URL
          }

          // Check if results are empty - this might mean the endpoint doesn't support bulk orders
          if (results.length === 0) {
            console.warn(`⚠️ ${baseUrl} returned empty results (bulk endpoint might not be supported)`);
            console.log(`⚠️ Trying next base URL...`);
            continue;  // Try next URL
          }

          // Success! We have actual results
          console.log(`✅ SUCCESS from ${baseUrl}: Got ${results.length} results`);
          return {
            status: 200,
            message: `Bulk order processing completed: ${results.filter(r => r.status === 'success').length} succeeded, ${results.filter(r => r.status === 'error').length} failed`,
            results,
          };

        } catch (error: any) {
          lastError = error;

          // Handle Axios errors with detailed logging
          if (axios.isAxiosError(error)) {
            const status = error.response?.status;
            const responseData = error.response?.data;

            console.error(`❌ Steadfast Bulk API Error for ${baseUrl}:`, {
              status,
              statusText: error.response?.statusText,
              responseData,
              headers: error.response?.headers,
            });

            // For auth errors, don't try other URLs
            if (status === 401 || status === 403) {
              return {
                status: 401,
                message: "Authentication failed. Please check your API credentials.",
                results: [],
              };
            }

            // For validation errors, don't try other URLs
            if (status === 400 || status === 422) {
              return {
                status: status,
                message: responseData?.message || "Validation error from Steadfast API",
                results: [],
              };
            }

            // For timeout or network errors, try next URL
            console.log(`⚠️ Trying next base URL after error...`);
            continue;
          }

          // For non-Axios errors, try next URL
          console.log(`⚠️ Unexpected error, trying next base URL...`);
          continue;
        }
      }

      // All URLs failed
      if (axios.isAxiosError(lastError)) {
        const status = lastError.response?.status;

        if (lastError.code === "ECONNABORTED" || lastError.message?.includes("timeout")) {
          return {
            status: 408,
            message: "Request timeout - please try again with fewer orders",
            results: [],
          };
        }

        return {
          status: status || 500,
          message: lastError.response?.data?.message || lastError.message || "All base URLs failed",
          results: [],
        };
      }

      return {
        status: 500,
        message: lastError?.message || "All base URLs failed",
        results: [],
      };
    } catch (error: any) {
      console.error("❌ Steadfast Bulk API unexpected error:", error);
      return {
        status: 500,
        message: error?.message || "Unknown error occurred",
        results: [],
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
   * Generate Steadfast-compatible invoice ID from order ID
   * Steadfast requires: alpha-numeric including hyphens and underscores
   * Examples from docs: 12366, abc123, 12abchd, Aa12-das4, a_sdfd-wq
   *
   * IMPORTANT: Always generate a unique Steadfast invoice to avoid conflicts
   * with existing invoices in Steadfast's system from previous attempts.
   */
  static generateInvoiceId(orderId: string, _existingInvoiceId?: string): string {
    // ALWAYS generate a Steadfast-specific invoice to ensure uniqueness
    // and avoid conflicts with existing invoices in Steadfast's system

    // Create a hash from the order ID for consistency (same order always gets same invoice)
    const hash = orderId.split('').reduce((acc, char) => {
      return ((acc << 5) - acc) + char.charCodeAt(0);
    }, 0);

    const hashStr = Math.abs(hash).toString(36).toUpperCase();
    const timestamp = Date.now().toString(36).toUpperCase();

    // Format: INV-{timestamp}-{hash}
    // Example: INV-KW7X2N8M-A3F2
    // This ensures uniqueness while being deterministic for the same order at the same time
    return `INV-${timestamp}-${hashStr}`;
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

    // Generate Steadfast-compatible invoice ID
    // Use stored steadfast_invoice_id if available (for retry consistency)
    // Otherwise generate a new one from order ID
    const invoiceId = orderDetails.steadfastInvoiceId ||
                      SteadfastService.generateInvoiceId(
                        orderDetails.id,
                        orderDetails.invoiceId
                      );

    return {
      invoice: invoiceId,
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
