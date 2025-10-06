/**
 * SMS Provider Implementations
 *
 * This file contains all SMS provider implementations and their configurations.
 * Each provider has its own class with specific API implementations.
 */

import { ISMSConfig } from "../types/smsConfig.types";
import { SMSResponse } from "../types/smsTemplate.types";
import { formatPhoneNumbers } from "./phoneNumberUtils";

/**
 * Base SMS Provider Interface
 */
export interface ISMSProvider {
  sendSMS(phoneNumbers: string[], message: string): Promise<SMSResponse>;
  checkBalance?(): Promise<SMSResponse>;
  checkDeliveryStatus?(smsId: string): Promise<SMSResponse>;
}

/**
 * Bulk SMS BD Provider Implementation
 */
export class BulkSMSBDProvider implements ISMSProvider {
  private config: ISMSConfig;

  constructor(config: ISMSConfig) {
    this.config = config;
  }

  async sendSMS(phoneNumbers: string[], message: string): Promise<SMSResponse> {
    try {
      const formattedNumbers = formatPhoneNumbers(phoneNumbers);
      const numbersString = formattedNumbers.join(",");

      // URL encode the message
      const encodedMessage = encodeURIComponent(message);

      // Get API key and sender ID based on config type
      const apiKey = (this.config as any).apiKey;
      const senderId = (this.config as any).senderId || "Random";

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
}

/**
 * Bulk SMS Dhaka Provider Implementation
 */
export class BulkSMSDhakaProvider implements ISMSProvider {
  private config: ISMSConfig;

  constructor(config: ISMSConfig) {
    this.config = config;
  }

  async sendSMS(phoneNumbers: string[], message: string): Promise<SMSResponse> {
    try {
      const apiKey = (this.config as any).apiKey;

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
          sender_id: (this.config as any).senderId || "Default",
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
}

/**
 * Custom API Provider Implementation (Enhanced for SMS in BD)
 */
export class CustomAPIProvider implements ISMSProvider {
  private config: ISMSConfig;

  constructor(config: ISMSConfig) {
    this.config = config;
  }

  async sendSMS(phoneNumbers: string[], message: string): Promise<SMSResponse> {
    try {
      const customConfig = this.config as any;

      if (!customConfig.apiUrl) {
        throw new Error("Custom API URL not configured");
      }

      const method = (customConfig.httpMethod || "GET").toUpperCase();

      // Format phone numbers for SMS in BD (support both single and multiple)
      const formattedNumbers = formatPhoneNumbers(phoneNumbers);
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
        hasApiKey: !!customConfig.apiKey,
        hasSenderId: !!customConfig.senderId,
        config: {
          apiUrl: customConfig.apiUrl,
          httpMethod: customConfig.httpMethod,
          hasParameters: !!customConfig.parameters,
        },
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
        console.error("Custom API SMS Failed:", {
          url: method === "GET" ? url : customConfig.apiUrl,
          method,
          statusCode: response.status,
          responseText: responseText,
          parsedResponse: parsedResponse,
        });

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

  async checkBalance(): Promise<SMSResponse> {
    try {
      const customConfig = this.config as any;
      const apiKey = customConfig.apiKey;

      if (!apiKey) {
        return {
          success: false,
          message:
            "API key not configured for balance check. Balance check requires apiKey in config.",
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

  async checkDeliveryStatus(smsId: string): Promise<SMSResponse> {
    try {
      const customConfig = this.config as any;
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

/**
 * SMS Provider Factory
 */
export class SMSProviderFactory {
  static createProvider(config: ISMSConfig): ISMSProvider {
    switch (config.provider) {
      case "BULK_SMS_BD":
        return new BulkSMSBDProvider(config);

      case "BULK_SMS_DHAKA":
        return new BulkSMSDhakaProvider(config);

      case "CUSTOM":
        return new CustomAPIProvider(config);

      default:
        throw new Error(`Unsupported SMS provider: ${config.provider}`);
    }
  }
}
