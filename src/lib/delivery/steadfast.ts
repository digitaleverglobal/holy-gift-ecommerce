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
   * Create bulk orders in Steadfast (up to 500 orders at once)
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
      status: "success" | "error";
      recipient_name?: string;
      recipient_address?: string;
      recipient_phone?: string;
      cod_amount?: string;
      note?: string | null;
    }>;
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

      // Validate all orders before sending
      const validationErrors: string[] = [];
      ordersData.forEach((order, index) => {
        try {
          this.validateOrderData(order);
        } catch (error) {
          const errorMsg = error instanceof Error ? error.message : "Unknown error";
          validationErrors.push(`Order ${index + 1} (${order.invoice}): ${errorMsg}`);
        }
      });

      if (validationErrors.length > 0) {
        return {
          status: 400,
          message: "Validation failed",
          results: [],
        };
      }

      // Try different base URLs, authentication methods, and payload formats
      const baseUrls = SteadfastService.BASE_URLS;
      const authFormats = this.getAlternativeAuthHeaders();

      // Also try different payload formats
      // Try minimal payload first (based on PHP example from docs)
      const minimalOrdersData = ordersData.map(order => ({
        invoice: order.invoice,
        recipient_name: order.recipient_name,
        recipient_address: order.recipient_address,
        recipient_phone: order.recipient_phone,
        cod_amount: order.cod_amount,
        note: order.note || '',
      }));

      const payloadFormats = [
        { name: 'wrapped-minimal', payload: { data: minimalOrdersData } },
        { name: 'wrapped-full', payload: { data: ordersData } },
        { name: 'direct', payload: ordersData }, // Try sending array directly
      ];

      let lastError: any = null;

      for (let u = 0; u < baseUrls.length; u++) {
        const baseUrl = baseUrls[u];

        console.log(`🌐 Trying base URL: ${baseUrl}`);

        console.log("Steadfast Bulk API request:", {
          url: `${baseUrl}/create_order/bulk-order`,
          orderCount: ordersData.length,
          hasApiKey: !!this.apiKey,
          hasSecretKey: !!this.secretKey,
          samplePayload: ordersData.slice(0, 2).map((order) => ({
            invoice: order.invoice,
            recipient_name: order.recipient_name,
            recipient_phone: order.recipient_phone,
            cod_amount: order.cod_amount,
          })),
          payloadStructure: typeof { data: ordersData },
          payloadKeys: Object.keys({ data: ordersData }),
        });

        for (let i = 0; i < authFormats.length; i++) {
          const headers = authFormats[i];

        for (let j = 0; j < payloadFormats.length; j++) {
          const payloadFormat = payloadFormats[j];

          try {
            const response = await this.retryWithBackoff(
              async () => {
                const requestPayload = payloadFormat.payload;
                console.log(`📤 Sending bulk request with payload format '${payloadFormat.name}':`, {
                  payloadName: payloadFormat.name,
                  keys: typeof requestPayload === 'object' && !Array.isArray(requestPayload) && requestPayload !== null ? Object.keys(requestPayload) : 'N/A (array)',
                  isArrayPayload: Array.isArray(requestPayload),
                  arrayLength: Array.isArray(requestPayload) ? requestPayload.length : 'N/A',
                  payloadStringSample: JSON.stringify(requestPayload).substring(0, 300) + '...',
                });
                console.log('📦 Full payload sample:', JSON.stringify(requestPayload, null, 2).substring(0, 800));

                return await axios.post<{
                  status?: number;
                  message?: string;
                  data?: Array<{
                    invoice: string;
                    consignment_id: number | null;
                    tracking_code: string | null;
                    status: "success" | "error";
                    recipient_name?: string;
                    recipient_address?: string;
                    recipient_phone?: string;
                    cod_amount?: string;
                    note?: string | null;
                  }>;
                }>(
                  `${baseUrl}/create_order/bulk-order`,
                  requestPayload,
                  {
                    headers,
                    timeout: 120000, // 2 minute timeout for bulk operations
                    maxRedirects: 5,
                  }
                );
              },
              2, // Max 2 retries
              3000 // Start with 3 second delay for bulk
            );

            console.log(`✅ Bulk auth format ${i + 1}, payload format '${payloadFormat.name}' succeeded (status ${response.status})`);
            console.log("🔍 Steadfast RAW RESPONSE:", {
              status: response.status,
              statusText: response.statusText,
              dataType: typeof response.data,
              dataKeys: response.data ? Object.keys(response.data) : "no data",
              fullResponse: response.data,
              isArray: Array.isArray(response.data),
              dataValue: response.data?.data,
              dataValueIsArray: Array.isArray(response.data?.data),
            });

            // Handle the response - Steadfast returns the array directly or wrapped in data
            const results = response.data?.data || response.data || [];

            console.log("🔍 EXTRACTED RESULTS:", {
              isArray: Array.isArray(results),
              length: Array.isArray(results) ? results.length : "not array",
              firstItem: Array.isArray(results) && results.length > 0 ? results[0] : "no items",
            });

            // Check if we got actual results (not empty)
            if (!Array.isArray(results) || results.length === 0) {
              console.warn(`⚠️ Payload format '${payloadFormat.name}' returned empty results:`, {
                status: response.status,
                message: response.data?.message,
                responseData: response.data,
                responseHeaders: response.headers,
              });
              lastError = {
                message: `Payload format '${payloadFormat.name}' returned empty results - API may have rejected all orders (possibly duplicate invoices or validation errors)`,
                response,
                emptyResults: true,
              };
              // Continue to next format
              continue;
            }

            // We have results! Return success
            console.log(`✅ SUCCESS with payload format '${payloadFormat.name}': Got ${results.length} results`);
            return {
              status: 200,
              message: `Bulk order processing completed`,
              results: results,
            };
          } catch (error: any) {
            lastError = error;
            console.log(
              `❌ Bulk auth format ${i + 1}, payload format '${payloadFormat.name}' failed:`,
              error.response?.status || error.message
            );

            // For 401 errors, continue to next format
            if (error.response?.status === 401) {
              // Continue to next payload format or auth format
              continue;
            }

            // For non-401 errors, only return if this is the last combination
            const isLastAuthFormat = i === authFormats.length - 1;
            const isLastPayloadFormat = j === payloadFormats.length - 1;

            if (isLastAuthFormat && isLastPayloadFormat) {
              // Last combination - return error response
              if (error.response) {
                return {
                  status: error.response.status,
                  message:
                    error.response.data?.message ||
                    error.response.data?.error ||
                    "Bulk API request failed",
                  results: [],
                };
              }
              if (error.code === "ECONNABORTED" || error.message?.includes("timeout")) {
                return {
                  status: 408,
                  message: "Bulk request timeout - please try again with fewer orders",
                  results: [],
                };
              }
              return {
                status: 500,
                message: error.message || "Unknown error occurred",
                results: [],
              };
            }
            // Not the last combination, continue trying
            continue;
          }
        }
      }

      // All auth/payload formats failed for this URL, try next URL
      console.warn(`⚠️ All formats failed for URL: ${baseUrl}, trying next URL...`);
    }

    // All URLs failed
    return {
      status: 500,
      message: lastError?.message || "All base URLs, authentication, and payload formats failed",
      results: [],
    };
    } catch (error: any) {
      console.error("Steadfast Bulk API error:", error);

      return {
        status: 500,
        message: error.message || "Unknown error occurred",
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
