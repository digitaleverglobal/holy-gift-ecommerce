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
 * REVE SMS Provider Implementation
 */
export class ReveSMSProvider implements ISMSProvider {
  private config: ISMSConfig;

  constructor(config: ISMSConfig) {
    this.config = config;
  }

  async sendSMS(phoneNumbers: string[], message: string): Promise<SMSResponse> {
    try {
      const customConfig = this.config as any;
      const apiKey = customConfig.apiKey;
      const secretKey = customConfig.secretKey;
      const senderId = customConfig.senderId;

      if (!apiKey || !secretKey) {
        return {
          success: false,
          message: "API key or Secret key not configured for REVE SMS",
        };
      }

      const formattedNumbers = formatPhoneNumbers(phoneNumbers);

      // Send SMS to each number
      const results = await Promise.all(
        formattedNumbers.map(async (phoneNumber) => {
          const url = new URL("https://smpp.revesms.com:7790/sendtext");
          url.searchParams.append("apikey", apiKey);
          url.searchParams.append("secretkey", secretKey);
          url.searchParams.append("callerID", senderId);
          url.searchParams.append("toUser", phoneNumber);
          url.searchParams.append("messageContent", message);

          const response = await fetch(url.toString());
          const data = await response.json();

          return {
            phoneNumber,
            status: data.Status,
            text: data.Text,
            messageId: data.Message_ID,
          };
        })
      );

      // Check if all messages were accepted
      const allSuccess = results.every((r) => r.status === "0");
      const messageIds = results
        .filter((r) => r.messageId)
        .map((r) => r.messageId);

      return {
        success: allSuccess,
        message: allSuccess
          ? "SMS sent successfully via REVE SMS"
          : "Some SMS failed to send",
        data: {
          results,
          messageIds,
        },
      };
    } catch (error) {
      return {
        success: false,
        message: "Error sending SMS via REVE SMS",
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
          message: "API key not configured",
        };
      }

      // Use client_id from apiKey or a separate field if needed
      const clientId = apiKey; // Adjust based on your config
      const url = `https://smpp.revesms.com/sms/smsConfiguration/smsClientBalance.jsp?client=${clientId}`;

      const response = await fetch(url);
      const balanceText = await response.text();

      return {
        success: response.ok,
        message: response.ok
          ? "Balance retrieved successfully"
          : "Failed to retrieve balance",
        data: {
          status: "success",
          balance: balanceText.trim(),
          provider: "REVE_SMS",
        },
      };
    } catch (error) {
      return {
        success: false,
        message: "Error checking balance",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  async checkDeliveryStatus(smsId: string): Promise<SMSResponse> {
    try {
      const customConfig = this.config as any;
      const apiKey = customConfig.apiKey;
      const secretKey = customConfig.secretKey;

      if (!apiKey || !secretKey) {
        return {
          success: false,
          message: "API key or Secret key not configured",
        };
      }

      const url = new URL("https://smpp.revesms.com:7790/getstatus");
      url.searchParams.append("apikey", apiKey);
      url.searchParams.append("secretkey", secretKey);
      url.searchParams.append("messageid", smsId);

      const response = await fetch(url.toString());
      const data = await response.json();

      const statusDescription = this.getStatusDescription(data.Text);

      return {
        success: data.Status === "0",
        message: statusDescription,
        data: {
          status: data.Text,
          messageId: data.Message_ID,
          deliveryTime: data["Delivery Time"],
        },
      };
    } catch (error) {
      return {
        success: false,
        message: "Error checking delivery status",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private getStatusDescription(status: string): string {
    const statusDescriptions: Record<string, string> = {
      DELIVRD: "Message delivered successfully",
      PENDING: "Message is pending delivery",
      SENT: "Message sent to operator",
      REJECTD: "Message rejected",
      ACCEPTD: "Message accepted for delivery",
    };

    return statusDescriptions[status] || `Status: ${status}`;
  }
}

/**
 * SMSQ Provider Implementation
 */
export class SMSQProvider implements ISMSProvider {
  private config: ISMSConfig;

  constructor(config: ISMSConfig) {
    this.config = config;
  }

  async sendSMS(phoneNumbers: string[], message: string): Promise<SMSResponse> {
    try {
      const smsQConfig = this.config as any;
      const apiKey = smsQConfig.apiKey;
      const clientId = smsQConfig.clientId;
      const senderId = smsQConfig.senderId || "Holy Gift";

      if (!apiKey || !clientId) {
        return {
          success: false,
          message: "SMSQ API Key and Client ID are required",
        };
      }

      // Format phone numbers for SMSQ (international format without +)
      const formattedNumbers = phoneNumbers.map((phone) => {
        let cleanPhone = phone.replace(/\D/g, "");
        if (cleanPhone.startsWith("880")) {
          return cleanPhone;
        } else if (cleanPhone.startsWith("0")) {
          return "88" + cleanPhone;
        } else if (cleanPhone.length === 11 && cleanPhone.startsWith("1")) {
          return "880" + cleanPhone;
        } else if (cleanPhone.length === 10) {
          return "880" + cleanPhone;
        }
        return "880" + cleanPhone;
      });

      const numbersString = formattedNumbers.join(",");

      const requestBody = {
        senderId: senderId,
        message: message,
        mobileNumbers: numbersString,
        apiKey: apiKey,
        clientId: clientId,
        isUnicode: false,
        isFlash: false,
      };

      const response = await fetch("http://api.smsq.global/api/v2/SendSMS", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const result = await response.json();

      if (result.ErrorCode === 0) {
        const messageIds = result.Data?.map((d: any) => d.MessageId).filter(
          Boolean
        );
        return {
          success: true,
          message: "SMS sent successfully via SMSQ",
          data: {
            messageIds,
            provider: "SMSQ",
          },
        };
      } else {
        return {
          success: false,
          message: `SMSQ Error (${result.ErrorCode}): ${result.ErrorDescription}`,
        };
      }
    } catch (error) {
      console.error("SMSQ Send SMS Error:", error);
      return {
        success: false,
        message: "Failed to send SMS via SMSQ",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  async checkBalance(): Promise<SMSResponse> {
    try {
      const smsQConfig = this.config as any;
      const apiKey = smsQConfig.apiKey;
      const clientId = smsQConfig.clientId;

      if (!apiKey || !clientId) {
        return {
          success: false,
          message: "SMSQ API Key and Client ID are required",
        };
      }

      const url = `http://api.smsq.global/api/v2/Balance?ApiKey=${encodeURIComponent(
        apiKey
      )}&ClientId=${encodeURIComponent(clientId)}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();

      if (result.ErrorCode === 0 && result.Data?.length > 0) {
        const smsData = result.Data.find((d: any) => d.PluginType === "SMS");
        if (smsData) {
          return {
            success: true,
            message: "Balance retrieved successfully",
            data: {
              credits: smsData.Credits,
              provider: "SMSQ",
            },
          };
        }
      }

      return {
        success: false,
        message: `SMSQ Balance Error (${result.ErrorCode}): ${result.ErrorDescription}`,
      };
    } catch (error) {
      console.error("SMSQ Check Balance Error:", error);
      return {
        success: false,
        message: "Failed to check SMSQ balance",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  async checkDeliveryStatus(smsId: string): Promise<SMSResponse> {
    try {
      const smsQConfig = this.config as any;
      const apiKey = smsQConfig.apiKey;
      const clientId = smsQConfig.clientId;

      if (!apiKey || !clientId) {
        return {
          success: false,
          message: "SMSQ API Key and Client ID are required",
        };
      }

      const url = `http://api.smsq.global/api/v2/MessageStatus?ApiKey=${encodeURIComponent(
        apiKey
      )}&ClientId=${encodeURIComponent(
        clientId
      )}&MessageId=${encodeURIComponent(smsId)}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();

      if (result.ErrorCode === 0 && result.Data) {
        const status = result.Data.Status;
        const description = this.getStatusDescription(status);
        return {
          success: true,
          message: description,
          data: {
            status,
            description,
            provider: "SMSQ",
          },
        };
      } else {
        return {
          success: false,
          message: `SMSQ Status Error (${result.ErrorCode}): ${result.ErrorDescription}`,
        };
      }
    } catch (error) {
      console.error("SMSQ Check Delivery Status Error:", error);
      return {
        success: false,
        message: "Failed to check SMSQ delivery status",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  private getStatusDescription(status: string): string {
    const statusDescriptions: Record<string, string> = {
      DELIVRD: "Message delivered successfully",
      PENDING: "Message is pending delivery",
      FAILED: "Message delivery failed",
      EXPIRED: "Message expired",
      REJECTED: "Message was rejected",
      BLACKLIST: "Number is blacklisted",
      UNDELIV: "Message undelivered",
      UNKNOWN: "Unknown status",
    };

    return statusDescriptions[status] || `Status: ${status}`;
  }
}

/**
 * Custom API Provider Implementation (Enhanced for SMS in BD and SMSQ)
 */
export class CustomAPIProvider implements ISMSProvider {
  private config: ISMSConfig;

  constructor(config: ISMSConfig) {
    this.config = config;
  }

  /**
   * Detect which provider is being used based on the API URL
   */
  private detectProvider(): "SMS_IN_BD" | "GENERIC" {
    const customConfig = this.config as any;
    const apiUrl = customConfig.apiUrl?.toLowerCase() || "";

    if (apiUrl.includes("smsinbd.com")) {
      return "SMS_IN_BD";
    }
    return "GENERIC";
  }

  /**
   * Format phone numbers for SMSQ (use international format without +)
   */
  private formatPhoneNumbersForSMSQ(phoneNumbers: string[]): string[] {
    return phoneNumbers.map((phone) => {
      let cleanPhone = phone.replace(/\D/g, ""); // Remove non-digits

      // SMSQ requires international format (country code + number)
      // For Bangladesh: 8801XXXXXXXXX (880 + 11 digits)

      // If already has country code, use as-is
      if (cleanPhone.startsWith("880")) {
        return cleanPhone; // Already in correct format
      } else if (cleanPhone.startsWith("88")) {
        // Might be missing one '0', add it
        if (cleanPhone.length === 13) {
          return cleanPhone; // 88 + 11 digits = correct
        }
        return "880" + cleanPhone.substring(2); // Fix to 880
      } else if (cleanPhone.startsWith("0")) {
        // Local format starting with 0 (e.g., 01701741656)
        return "88" + cleanPhone; // Add country code
      } else if (cleanPhone.length === 11 && cleanPhone.startsWith("1")) {
        // 11-digit number starting with 1 (e.g., 1701741656)
        return "880" + cleanPhone; // Add full country code
      } else if (cleanPhone.length === 10) {
        // 10-digit number
        return "880" + cleanPhone;
      }

      // Default: assume it needs country code
      return "880" + cleanPhone;
    });
  }

  /**
   * Send SMS via SMSQ provider
   */
  private async sendSMSViaSMSQ(
    phoneNumbers: string[],
    message: string
  ): Promise<SMSResponse> {
    try {
      const customConfig = this.config as any;

      // SMSQ uses numbers without country code (e.g., 1700000000)
      const formattedNumbers = this.formatPhoneNumbersForSMSQ(phoneNumbers);

      // Extract ApiKey and ClientId from parameters
      const apiKeyMatch = customConfig.parameters?.match(/ApiKey=\{([^}]+)\}/);
      const clientIdMatch =
        customConfig.parameters?.match(/ClientId=\{([^}]+)\}/);

      if (!apiKeyMatch || !clientIdMatch) {
        console.error("SMSQ Configuration Error:", {
          hasParameters: !!customConfig.parameters,
          parameters: customConfig.parameters,
        });
        return {
          success: false,
          message:
            "SMSQ ApiKey or ClientId not found in parameters. Expected format: ApiKey={key}&ClientId={id}",
        };
      }

      const apiKey = apiKeyMatch[1];
      const clientId = clientIdMatch[1];
      const senderId = "Holy Gift";

      // SMSQ API expects comma-separated numbers without country code
      const numbersString = formattedNumbers.join(",");

      console.log("SMSQ SMS Request:", {
        apiUrl: customConfig.apiUrl,
        senderId,
        originalNumbers: phoneNumbers,
        formattedNumbers,
        numbersString,
        messageLength: message.length,
        method: customConfig.httpMethod || "GET",
      });

      const method = (customConfig.httpMethod || "GET").toUpperCase();

      if (method === "POST") {
        // POST method for SMSQ
        const requestBody = {
          SenderId: senderId,
          Message: message,
          MobileNumbers: numbersString,
          ApiKey: apiKey,
          ClientId: clientId,
          Is_Unicode: false,
          Is_Flash: false,
        };

        console.log("SMSQ POST Request Body:", requestBody);

        const response = await fetch(`${customConfig.apiUrl}/SendSMS`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        });

        const result = await response.json();

        console.log("SMSQ POST Response:", {
          status: response.status,
          statusText: response.statusText,
          result,
        });

        // Log full Data array for debugging
        console.log(
          "SMSQ POST Response Data (Full):",
          JSON.stringify(result.Data, null, 2)
        );

        if (result.ErrorCode === 0) {
          // Check for message-level errors
          const hasMessageErrors = result.Data?.some(
            (d: any) => d.MessageErrorCode && d.MessageErrorCode !== 0
          );

          if (hasMessageErrors) {
            const errors = result.Data?.map((d: any) => ({
              number: d.MobileNumber,
              errorCode: d.MessageErrorCode,
              errorMessage: d.MessageErrorDescription,
            }));

            console.error("SMSQ Message-Level Errors:", errors);

            return {
              success: false,
              message: `SMSQ Message Error (Code ${errors[0].errorCode}): ${errors[0].errorMessage}`,
              error: {
                messageErrors: errors,
                fullResponse: result,
              },
            };
          }

          const messageIds =
            result.Data?.map(
              (d: any) => d.MessageId || d.messageid || d.messageId
            ) || [];
          console.log("SMSQ SMS Sent Successfully:", {
            messageIds,
            errorDescription: result.ErrorDescription,
            dataCount: result.Data?.length,
            fullDataObjects: result.Data,
          });
          return {
            success: true,
            message: "SMS sent successfully via SMSQ (POST)",
            data: {
              response: result,
              messageIds: messageIds,
              phoneNumbers: formattedNumbers,
              rawData: result.Data, // Include raw data for debugging
            },
          };
        } else {
          console.error("SMSQ Error Response:", {
            errorCode: result.ErrorCode,
            errorDescription: result.ErrorDescription,
            fullResponse: result,
          });
          return {
            success: false,
            message: `SMSQ Error (Code ${result.ErrorCode}): ${
              result.ErrorDescription || "Unknown error"
            }`,
            error: result,
          };
        }
      } else {
        // GET method for SMSQ
        const params = new URLSearchParams({
          ApiKey: apiKey,
          ClientId: clientId,
          SenderId: senderId,
          Message: message,
          MobileNumbers: numbersString,
        });

        const url = `${customConfig.apiUrl}/SendSMS?${params.toString()}`;

        console.log("SMSQ GET Request URL:", url);

        const response = await fetch(url, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        const result = await response.json();

        console.log("SMSQ GET Response:", {
          status: response.status,
          statusText: response.statusText,
          result,
        });

        // Log full Data array for debugging
        console.log(
          "SMSQ Response Data (Full):",
          JSON.stringify(result.Data, null, 2)
        );

        if (result.ErrorCode === 0) {
          // Check for message-level errors
          const hasMessageErrors = result.Data?.some(
            (d: any) => d.MessageErrorCode && d.MessageErrorCode !== 0
          );

          if (hasMessageErrors) {
            const errors = result.Data?.map((d: any) => ({
              number: d.MobileNumber,
              errorCode: d.MessageErrorCode,
              errorMessage: d.MessageErrorDescription,
            }));

            console.error("SMSQ Message-Level Errors:", errors);

            return {
              success: false,
              message: `SMSQ Message Error (Code ${errors[0].errorCode}): ${errors[0].errorMessage}`,
              error: {
                messageErrors: errors,
                fullResponse: result,
              },
            };
          }

          const messageIds =
            result.Data?.map(
              (d: any) => d.MessageId || d.messageid || d.messageId
            ) || [];
          console.log("SMSQ SMS Sent Successfully:", {
            messageIds,
            errorDescription: result.ErrorDescription,
            dataCount: result.Data?.length,
            fullDataObjects: result.Data,
          });
          return {
            success: true,
            message: "SMS sent successfully via SMSQ (GET)",
            data: {
              response: result,
              messageIds: messageIds,
              phoneNumbers: formattedNumbers,
              rawData: result.Data, // Include raw data for debugging
            },
          };
        } else {
          console.error("SMSQ Error Response:", {
            errorCode: result.ErrorCode,
            errorDescription: result.ErrorDescription,
            fullResponse: result,
          });
          return {
            success: false,
            message: `SMSQ Error (Code ${result.ErrorCode}): ${
              result.ErrorDescription || "Unknown error"
            }`,
            error: result,
          };
        }
      }
    } catch (error) {
      console.error("SMSQ SMS Exception:", {
        error,
        message: error instanceof Error ? error.message : "Unknown error",
        stack: error instanceof Error ? error.stack : undefined,
      });
      return {
        success: false,
        message: "Error sending SMS via SMSQ",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  /**
   * Send SMS via SMS in BD provider
   */
  private async sendSMSViaSMSInBD(
    phoneNumbers: string[],
    message: string
  ): Promise<SMSResponse> {
    try {
      const customConfig = this.config as any;
      const method = (customConfig.httpMethod || "GET").toUpperCase();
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
            if (customConfig.headers.trim().startsWith("{")) {
              headers = JSON.parse(customConfig.headers);
            } else {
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
          .replace(/\{sms_text\}/g, encodeURIComponent(message))
          .replace(/\{message\}/g, encodeURIComponent(message))
          .replace(/\{message_content\}/g, encodeURIComponent(message))
          .replace(/\{mobile_number\}/g, numbersString)
          .replace(/\{contact_number\}/g, numbersString)
          .replace(/\{numbers\}/g, numbersString)
          .replace(/\{phone\}/g, numbersString)
          .replace(/\{api_key\}/g, customConfig.apiKey || "")
          .replace(/\{api_token\}/g, customConfig.apiKey || "")
          .replace(/\{sender_id\}/g, customConfig.senderId || "")
          .replace(/\{senderid\}/g, customConfig.senderId || "");

        if (method === "GET") {
          url += (url.includes("?") ? "&" : "?") + params;
        } else {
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

      console.log(`Sending SMS via SMS in BD (${method}):`, {
        url: method === "GET" ? url : customConfig.apiUrl,
        method,
        phoneCount: phoneNumbers.length,
      });

      const response = await fetch(url, requestOptions);
      const responseText = await response.text();

      let parsedResponse;
      try {
        parsedResponse = JSON.parse(responseText);
      } catch (e) {
        parsedResponse = { message: responseText };
      }

      const isSuccess =
        response.ok &&
        (parsedResponse.status === "success" ||
          responseText.toLowerCase().includes("success") ||
          responseText.toLowerCase().includes("sent"));

      if (isSuccess) {
        return {
          success: true,
          message: "SMS sent successfully via SMS in BD",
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
          }),
        };
      }
    } catch (error) {
      console.error("SMS in BD Error:", error);
      return {
        success: false,
        message: "Error sending SMS via SMS in BD",
        error: error instanceof Error ? error.message : "Unknown error",
      };
    }
  }

  async sendSMS(phoneNumbers: string[], message: string): Promise<SMSResponse> {
    try {
      const customConfig = this.config as any;

      if (!customConfig.apiUrl) {
        throw new Error("Custom API URL not configured");
      }

      // Detect provider and route to appropriate handler
      const provider = this.detectProvider();

      switch (provider) {
        case "SMS_IN_BD":
          return await this.sendSMSViaSMSInBD(phoneNumbers, message);
        default:
          // Generic custom provider handling
          return await this.sendSMSViaSMSInBD(phoneNumbers, message);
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
      const provider = this.detectProvider();

      if (provider === "SMS_IN_BD") {
        // SMS in BD Balance Check
        const apiKey = customConfig.apiKey;

        if (!apiKey) {
          return {
            success: false,
            message: "API key not configured for balance check",
          };
        }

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
            message: "Balance retrieved successfully from SMS in BD",
            data: {
              status: "success",
              mask: parsedResult.mask || 0,
              nonmask: parsedResult.nonmask || 0,
              voice: parsedResult.voice || 0,
              totalBalance:
                (parsedResult.mask || 0) + (parsedResult.nonmask || 0),
              provider: "SMS_IN_BD",
            },
          };
        } else {
          return {
            success: false,
            message: parsedResult.message || "Failed to check balance",
            error: parsedResult,
          };
        }
      } else {
        // Generic provider - no balance check
        return {
          success: false,
          message: "Balance check not supported for this provider",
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
      const provider = this.detectProvider();

      if (provider === "SMS_IN_BD") {
        // SMS in BD Delivery Status Check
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
            message: "Delivery status retrieved successfully from SMS in BD",
            data: {
              smsId: smsId,
              status: parsedResult.smsStatus,
              message: parsedResult.message,
              statusDescription: this.getSMSInBDStatusDescription(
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
      } else {
        return {
          success: false,
          message: "Delivery status check not supported for this provider",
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

  private getSMSInBDStatusDescription(status: string): string {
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

  private getSMSQStatusDescription(status: string): string {
    const statusDescriptions: Record<string, string> = {
      DELIVRD: "Message delivered successfully",
      PENDING: "Message is pending delivery",
      FAILED: "Message delivery failed",
      EXPIRED: "Message expired",
      REJECTED: "Message was rejected",
      BLACKLIST: "Number is blacklisted",
      UNDELIV: "Message undelivered",
      UNKNOWN: "Unknown status",
    };

    return statusDescriptions[status] || `Status: ${status}`;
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

      case "REVE_SMS":
        return new ReveSMSProvider(config);

      case "SMSQ":
        return new SMSQProvider(config);

      case "CUSTOM":
        return new CustomAPIProvider(config);

      default:
        throw new Error(`Unsupported SMS provider: ${config.provider}`);
    }
  }
}
