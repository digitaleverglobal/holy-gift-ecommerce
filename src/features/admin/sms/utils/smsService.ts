import SMSConfigModel from "../schema/smsConfigSchema";
import SmsTemplateModel from "../schema/SmsTemplateSchema";
import { ISMSConfig, SMSProvider } from "../types/smsConfig.types";
import * as Handlebars from "handlebars";

interface SendSMSParams {
  templateKey: string;
  phoneNumber: string | string[];
  variables?: Record<string, string>;
  customMessage?: string;
}

interface SMSResponse {
  success: boolean;
  message: string;
  data?: any;
  error?: string | any;
}

class SMSService {
  private config: ISMSConfig | null = null;

  constructor() {
    // Register Handlebars helpers for SMS templates
    this.registerHandlebarsHelpers();
  }

  /**
   * Register custom Handlebars helpers for SMS templates
   */
  private registerHandlebarsHelpers() {
    // Helper for formatting currency
    Handlebars.registerHelper("currency", function (amount: number | string) {
      const num = typeof amount === "string" ? parseFloat(amount) : amount;
      return new Handlebars.SafeString(
        `৳${num.toLocaleString("en-BD", { minimumFractionDigits: 2 })}`
      );
    });

    // Helper for formatting dates
    Handlebars.registerHelper(
      "formatDate",
      function (date: string | Date, format?: string) {
        const dateObj = typeof date === "string" ? new Date(date) : date;
        const options: Intl.DateTimeFormatOptions = {};

        switch (format) {
          case "short":
            options.dateStyle = "short";
            break;
          case "medium":
            options.dateStyle = "medium";
            break;
          case "long":
            options.dateStyle = "long";
            break;
          case "time":
            options.timeStyle = "short";
            break;
          default:
            options.dateStyle = "medium";
            options.timeStyle = "short";
        }

        return new Handlebars.SafeString(
          dateObj.toLocaleString("en-US", options)
        );
      }
    );

    // Helper for capitalizing text
    Handlebars.registerHelper("capitalize", function (text: string) {
      if (!text) return "";
      return new Handlebars.SafeString(
        text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
      );
    });

    // Helper for uppercase text
    Handlebars.registerHelper("upper", function (text: string) {
      return new Handlebars.SafeString((text || "").toUpperCase());
    });

    // Helper for lowercase text
    Handlebars.registerHelper("lower", function (text: string) {
      return new Handlebars.SafeString((text || "").toLowerCase());
    });

    // Helper for phone number formatting
    Handlebars.registerHelper("formatPhone", function (phone: string) {
      if (!phone) return "";
      const formatted = phone.replace(/\D/g, "");
      if (formatted.startsWith("880")) {
        return new Handlebars.SafeString(
          `+${formatted.slice(0, 3)} ${formatted.slice(3, 5)} ${formatted.slice(
            5
          )}`
        );
      } else if (formatted.startsWith("88")) {
        return new Handlebars.SafeString(
          `+${formatted.slice(0, 2)} ${formatted.slice(2, 4)} ${formatted.slice(
            4
          )}`
        );
      }
      return new Handlebars.SafeString(phone);
    });

    // Helper for conditional text
    Handlebars.registerHelper(
      "ifEquals",
      function (arg1: any, arg2: any, options: any) {
        return arg1 == arg2
          ? options.fn(options.data?.root || {})
          : options.inverse(options.data?.root || {});
      }
    );

    // Helper for order status formatting
    Handlebars.registerHelper("orderStatus", function (status: string) {
      const statusMap: Record<string, string> = {
        pending: "Pending Confirmation",
        confirmed: "Order Confirmed",
        processing: "Being Processed",
        shipped: "On the Way",
        delivered: "Delivered Successfully",
        cancelled: "Order Cancelled",
        refunded: "Refund Processed",
      };
      return new Handlebars.SafeString(statusMap[status] || status);
    });

    // Helper for truncating text
    Handlebars.registerHelper(
      "truncate",
      function (text: string, length: number) {
        if (!text) return "";
        return new Handlebars.SafeString(
          text.length > length ? text.substring(0, length) + "..." : text
        );
      }
    );
  }

  /**
   * Get SMS configuration from database
   */
  private async getConfig(): Promise<ISMSConfig | null> {
    try {
      if (!this.config) {
        this.config = await (SMSConfigModel as any).findOne({ enabled: true });
      }
      return this.config;
    } catch (error) {
      console.error("Error fetching SMS config:", error);
      return null;
    }
  }

  /**
   * Get SMS template by key
   */
  private async getTemplate(key: string) {
    try {
      const template = await (SmsTemplateModel as any).findOne({
        key,
        enabled: true,
      });
      return template;
    } catch (error) {
      console.error(`Error fetching SMS template for key: ${key}`, error);
      return null;
    }
  }

  /**
   * Replace variables in template content using Handlebars
   */
  private replaceVariables(
    content: string,
    variables: Record<string, string> = {}
  ): string {
    try {
      // Compile the template with Handlebars
      const template = Handlebars.compile(content);

      // Prepare context with provided variables
      const context = {
        ...variables,
        // Add default system variables if not provided
        date_and_time:
          variables.date_and_time ||
          new Date().toLocaleString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }),
        current_date:
          variables.current_date ||
          new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
            day: "numeric",
          }),
        current_time:
          variables.current_time ||
          new Date().toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          }),
        year: variables.year || new Date().getFullYear().toString(),
        month:
          variables.month ||
          new Date().toLocaleDateString("en-US", { month: "long" }),
        day: variables.day || new Date().getDate().toString(),
      };

      // Render the template with context
      const processedContent = template(context);

      return processedContent;
    } catch (error) {
      console.error("Error processing template with Handlebars:", error);

      // Fallback to basic replacement if Handlebars fails
      let processedContent = content;

      // Add current date and time if not provided
      const now = new Date();
      const dateTime = now.toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });

      // Basic variable replacement for backward compatibility
      const allVariables = {
        ...variables,
        date_and_time: variables.date_and_time || dateTime,
        current_date: variables.current_date || now.toLocaleDateString(),
        current_time: variables.current_time || now.toLocaleTimeString(),
      };

      Object.entries(allVariables).forEach(([key, value]) => {
        const regex1 = new RegExp(`{{${key}}}`, "g");
        const regex2 = new RegExp(`{${key}}`, "g");
        processedContent = processedContent.replace(regex1, value);
        processedContent = processedContent.replace(regex2, value);
      });

      return processedContent;
    }
  }

  /**
   * Format phone numbers for Bangladesh
   */
  private formatPhoneNumber(phone: string): string {
    let cleanPhone = phone.replace(/\D/g, ""); // Remove non-digits

    // Handle Bangladesh numbers
    if (cleanPhone.startsWith("880")) {
      return cleanPhone; // Already in international format
    } else if (cleanPhone.startsWith("0")) {
      return "88" + cleanPhone; // Add country code
    } else if (cleanPhone.length === 11 && cleanPhone.startsWith("1")) {
      return "88" + cleanPhone; // Add country code for 11-digit numbers starting with 1
    } else if (cleanPhone.length === 10) {
      return "880" + cleanPhone; // Add full country code
    }

    return cleanPhone;
  }

  /**
   * Send SMS via Bulk SMS BD
   */
  private async sendViaBulkSMSBD(
    config: ISMSConfig,
    phoneNumbers: string[],
    message: string
  ): Promise<SMSResponse> {
    try {
      const formattedNumbers = phoneNumbers.map((num) =>
        this.formatPhoneNumber(num)
      );
      const numbersString = formattedNumbers.join(",");

      // URL encode the message
      const encodedMessage = encodeURIComponent(message);

      // Get API key and sender ID based on config type
      const apiKey = (config as any).apiKey;
      const senderId = (config as any).senderId || "Random";

      if (!apiKey) {
        return {
          success: false,
          message: "API key not configured for Bulk SMS BD",
        };
      }

      // Prepare request data
      const requestData = {
        api_key: apiKey,
        senderid: senderId,
        number: numbersString,
        message: encodedMessage,
        type: "text",
      };

      // Try POST method first (more reliable for long messages)
      const response = await fetch("http://bulksmsbd.net/api/smsapi", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestData),
      });

      const responseText = await response.text();

      // Check if response indicates success
      if (
        response.ok &&
        (responseText.includes("success") || responseText.includes("Success"))
      ) {
        return {
          success: true,
          message: "SMS sent successfully via Bulk SMS BD",
          data: responseText,
        };
      } else {
        // Fallback to GET method
        const getUrl = `http://bulksmsbd.net/api/smsapi?api_key=${requestData.api_key}&type=text&number=${numbersString}&senderid=${requestData.senderid}&message=${encodedMessage}`;

        const getResponse = await fetch(getUrl, { method: "GET" });
        const getResponseText = await getResponse.text();

        if (
          getResponse.ok &&
          (getResponseText.includes("success") ||
            getResponseText.includes("Success"))
        ) {
          return {
            success: true,
            message: "SMS sent successfully via Bulk SMS BD (GET)",
            data: getResponseText,
          };
        }

        return {
          success: false,
          message: "Failed to send SMS via Bulk SMS BD",
          error: getResponseText,
        };
      }
    } catch (error) {
      console.error("Bulk SMS BD Error:", error);
      return {
        success: false,
        message: "Error sending SMS via Bulk SMS BD",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Send SMS via Bulk SMS Dhaka (optional)
   */
  private async sendViaBulkSMSDhaka(
    config: ISMSConfig,
    phoneNumbers: string[],
    message: string
  ): Promise<SMSResponse> {
    try {
      const apiKey = (config as any).apiKey;

      if (!apiKey) {
        return {
          success: false,
          message: "API key not configured for Bulk SMS Dhaka",
        };
      }

      // Implementation for Bulk SMS Dhaka
      // This is a placeholder - adjust based on their actual API
      const response = await fetch("https://api.bulksmsdhaka.com/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          numbers: phoneNumbers,
          message: message,
          sender_id: (config as any).senderId || "Default",
        }),
      });

      const result = await response.json();
      return {
        success: response.ok,
        message: response.ok
          ? "SMS sent successfully via Bulk SMS Dhaka"
          : "Failed to send SMS",
        data: result,
      };
    } catch (error) {
      return {
        success: false,
        message: "Error sending SMS via Bulk SMS Dhaka",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Send SMS via Custom API (Enhanced for SMS in BD)
   */
  private async sendViaCustomAPI(
    config: ISMSConfig,
    phoneNumbers: string[],
    message: string
  ): Promise<SMSResponse> {
    try {
      const customConfig = config as any;

      if (!customConfig.apiUrl) {
        throw new Error("Custom API URL not configured");
      }

      const method = (customConfig.httpMethod || "GET").toUpperCase();

      // Format phone numbers for SMS in BD (support both single and multiple)
      const formattedNumbers = phoneNumbers.map((num) =>
        this.formatPhoneNumber(num)
      );
      const numbersString = formattedNumbers.join(",");

      let requestOptions: RequestInit = {
        method: method,
      };

      // Set headers based on method
      if (method === "POST") {
        requestOptions.headers = {
          "Content-Type": "application/x-www-form-urlencoded",
        };
      } else {
        requestOptions.headers = {};
      }

      // Parse custom headers if provided
      if (customConfig.headers) {
        try {
          let headers: Record<string, string>;
          if (typeof customConfig.headers === "string") {
            // Handle both JSON string and query string format
            if (customConfig.headers.trim().startsWith("{")) {
              headers = JSON.parse(customConfig.headers);
            } else {
              // Parse query string format headers
              headers = {};
              customConfig.headers.split("&").forEach((pair: string) => {
                const [key, value] = pair.split("=");
                if (key && value) {
                  headers[key.trim()] = decodeURIComponent(value.trim());
                }
              });
            }
          } else {
            headers = customConfig.headers;
          }
          requestOptions.headers = {
            ...(requestOptions.headers as Record<string, string>),
            ...headers,
          };
        } catch (e) {
          console.warn("Invalid headers format in config:", e);
        }
      }

      // Process parameters with enhanced placeholder replacement
      let url = customConfig.apiUrl;
      let body = null;

      if (customConfig.parameters) {
        let params = customConfig.parameters
          // SMS text/message replacements
          .replace(/\{sms_text\}/g, encodeURIComponent(message))
          .replace(/\{message\}/g, encodeURIComponent(message))
          .replace(/\{message_content\}/g, encodeURIComponent(message))

          // Phone number replacements
          .replace(/\{mobile_number\}/g, numbersString)
          .replace(/\{contact_number\}/g, numbersString)
          .replace(/\{numbers\}/g, numbersString)
          .replace(/\{phone\}/g, numbersString)

          // API credentials replacements
          .replace(/\{api_key\}/g, customConfig.apiKey || "")
          .replace(/\{api_token\}/g, customConfig.apiKey || "")
          .replace(/\{sender_id\}/g, customConfig.senderId || "")
          .replace(/\{senderid\}/g, customConfig.senderId || "");

        // Handle GET method
        if (method === "GET") {
          url += (url.includes("?") ? "&" : "?") + params;
        } else {
          // Handle POST method
          body = params;
          if (!requestOptions.headers) {
            requestOptions.headers = {};
          }
          (requestOptions.headers as Record<string, string>)["Content-Type"] =
            "application/x-www-form-urlencoded";
        }
      }

      if (body) {
        requestOptions.body = body;
      }

      console.log(`Sending SMS via Custom API (${method}):`, {
        url: method === "GET" ? url : customConfig.apiUrl,
        method,
        body: method === "POST" ? body : null,
        phoneCount: phoneNumbers.length,
      });

      const response = await fetch(url, requestOptions);
      const responseText = await response.text();

      // Enhanced response parsing for SMS in BD API
      let parsedResponse;
      try {
        parsedResponse = JSON.parse(responseText);
      } catch (e) {
        // If not JSON, treat as plain text
        parsedResponse = { message: responseText };
      }

      // Check for SMS in BD specific success indicators
      const isSuccess =
        response.ok &&
        (parsedResponse.status === "success" ||
          responseText.toLowerCase().includes("success") ||
          responseText.toLowerCase().includes("sent"));

      if (isSuccess) {
        return {
          success: true,
          message: "SMS sent successfully via Custom API (SMS in BD)",
          data: {
            response: parsedResponse,
            statusCode: response.status,
            phoneNumbers: formattedNumbers,
            smsCount: parsedResponse.SmsCount || phoneNumbers.length,
            smsId: parsedResponse.smsid || null,
          },
        };
      } else {
        return {
          success: false,
          message: `Failed to send SMS: ${
            parsedResponse.message || responseText
          }`,
          error: JSON.stringify({
            response: parsedResponse,
            statusCode: response.status,
            rawResponse: responseText,
          }),
        };
      }
    } catch (error) {
      console.error("Custom API SMS Error:", error);
      return {
        success: false,
        message: "Error sending SMS via Custom API",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Update template usage count
   */
  private async updateTemplateUsage(templateKey: string) {
    try {
      await (SmsTemplateModel as any).findOneAndUpdate(
        { key: templateKey },
        { $inc: { usage_count: 1 } }
      );
    } catch (error) {
      console.error("Error updating template usage:", error);
    }
  }

  /**
   * Main method to send SMS
   */
  async sendSMS(params: SendSMSParams): Promise<SMSResponse> {
    try {
      const {
        templateKey,
        phoneNumber,
        variables = {},
        customMessage,
      } = params;

      // Get configuration
      const config = await this.getConfig();
      if (!config) {
        return {
          success: false,
          message: "SMS service is not configured or disabled",
        };
      }

      // Get template if templateKey is provided
      let message = customMessage;
      if (!message && templateKey) {
        const template = await this.getTemplate(templateKey);
        if (!template) {
          return {
            success: false,
            message: `SMS template not found for key: ${templateKey}`,
          };
        }
        message = this.replaceVariables(template.content, variables);
      }

      if (!message) {
        return {
          success: false,
          message: "No message content provided",
        };
      }

      // Prepare phone numbers
      const phoneNumbers = Array.isArray(phoneNumber)
        ? phoneNumber
        : [phoneNumber];

      if (phoneNumbers.length === 0) {
        return {
          success: false,
          message: "No phone numbers provided",
        };
      }

      // Send SMS based on provider
      let result: SMSResponse;
      const provider = config.provider;

      switch (provider) {
        case SMSProvider.BULK_SMS_BD:
          result = await this.sendViaBulkSMSBD(config, phoneNumbers, message);
          break;
        case SMSProvider.BULK_SMS_DHAKA:
          result = await this.sendViaBulkSMSDhaka(
            config,
            phoneNumbers,
            message
          );
          break;
        case SMSProvider.CUSTOM:
          result = await this.sendViaCustomAPI(config, phoneNumbers, message);
          break;
        default:
          return {
            success: false,
            message: `Unsupported SMS provider: ${provider}`,
          };
      }

      // Update template usage count if successful and template was used
      if (result.success && templateKey) {
        await this.updateTemplateUsage(templateKey);
      }

      return result;
    } catch (error) {
      console.error("SMS Service Error:", error);
      return {
        success: false,
        message: "Internal SMS service error",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Send follow-up SMS if enabled
   */
  async sendFollowupSMS(params: SendSMSParams): Promise<SMSResponse> {
    const config = await this.getConfig();
    if (!config || !config.sendFollowupSMS) {
      return {
        success: false,
        message: "Follow-up SMS is disabled",
      };
    }

    return this.sendSMS(params);
  }

  /**
   * Test SMS sending (for admin testing)
   */
  async testSMS(
    phoneNumber: string,
    message: string = "Test SMS from your application"
  ): Promise<SMSResponse> {
    return this.sendSMS({
      templateKey: "",
      phoneNumber,
      customMessage: message,
    });
  }

  /**
   * Check SMS balance (SMS in BD specific)
   */
  async checkBalance(): Promise<SMSResponse> {
    try {
      const config = await this.getConfig();
      if (!config || config.provider !== SMSProvider.CUSTOM) {
        return {
          success: false,
          message: "Balance check only available for custom SMS providers",
        };
      }

      const customConfig = config as any;
      const apiKey = customConfig.apiKey;

      if (!apiKey) {
        return {
          success: false,
          message: "API key not configured",
        };
      }

      // SMS in BD balance check API
      const balanceUrl = `https://api.smsinbd.com/sms-api/balance?api_token=${apiKey}`;

      const response = await fetch(balanceUrl, { method: "GET" });
      const result = await response.text();

      let parsedResult;
      try {
        parsedResult = JSON.parse(result);
      } catch (e) {
        parsedResult = { message: result };
      }

      if (response.ok && parsedResult.status === "success") {
        return {
          success: true,
          message: "Balance retrieved successfully",
          data: {
            mask: parsedResult.mask || 0,
            nonmask: parsedResult.nonmask || 0,
            voice: parsedResult.voice || 0,
            totalBalance:
              (parsedResult.mask || 0) + (parsedResult.nonmask || 0),
          },
        };
      } else {
        return {
          success: false,
          message: parsedResult.message || "Failed to check balance",
          error: parsedResult,
        };
      }
    } catch (error) {
      return {
        success: false,
        message: "Error checking SMS balance",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Check SMS delivery status (SMS in BD specific)
   */
  async checkDeliveryStatus(smsId: string): Promise<SMSResponse> {
    try {
      const config = await this.getConfig();
      if (!config || config.provider !== SMSProvider.CUSTOM) {
        return {
          success: false,
          message:
            "Delivery status check only available for custom SMS providers",
        };
      }

      const customConfig = config as any;
      const apiKey = customConfig.apiKey;

      if (!apiKey) {
        return {
          success: false,
          message: "API key not configured",
        };
      }

      if (!smsId) {
        return {
          success: false,
          message: "SMS ID is required",
        };
      }

      // SMS in BD delivery status API
      const statusUrl = `https://api.smsinbd.com/sms-api/delivery-report?api_token=${apiKey}&smsId=${smsId}`;

      const response = await fetch(statusUrl, { method: "GET" });
      const result = await response.text();

      let parsedResult;
      try {
        parsedResult = JSON.parse(result);
      } catch (e) {
        parsedResult = { message: result };
      }

      if (response.ok && parsedResult.status === "success") {
        return {
          success: true,
          message: "Delivery status retrieved successfully",
          data: {
            smsId: smsId,
            status: parsedResult.smsStatus,
            message: parsedResult.message,
            statusDescription: this.getStatusDescription(
              parsedResult.smsStatus
            ),
          },
        };
      } else {
        return {
          success: false,
          message: parsedResult.message || "Failed to check delivery status",
          error: parsedResult,
        };
      }
    } catch (error) {
      return {
        success: false,
        message: "Error checking SMS delivery status",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Get human-readable description for SMS status
   */
  private getStatusDescription(status: string): string {
    const statusDescriptions: Record<string, string> = {
      Pending: "SMS is waiting to be sent to the desired number",
      Sent: "SMS was successfully sent",
      Delivered: "SMS was successfully delivered and received",
      Failed: "SMS was failed by the operator",
      UnDelivered: "SMS was not able to be delivered to the mobile number",
      Transmitted: "SMS was successfully transmitted to the destination",
    };

    return statusDescriptions[status] || `Unknown status: ${status}`;
  }
}

// Export singleton instance
export const smsService = new SMSService();

// Export utility functions
export const sendSMS = (params: SendSMSParams) => smsService.sendSMS(params);
export const sendFollowupSMS = (params: SendSMSParams) =>
  smsService.sendFollowupSMS(params);
export const testSMS = (phoneNumber: string, message?: string) =>
  smsService.testSMS(phoneNumber, message);
export const checkSMSBalance = () => smsService.checkBalance();
export const checkSMSDeliveryStatus = (smsId: string) =>
  smsService.checkDeliveryStatus(smsId);

export default smsService;
