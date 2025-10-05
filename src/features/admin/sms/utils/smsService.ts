import SMSConfigModel from "../schema/smsConfigSchema";
import SmsTemplateModel from "../schema/SmsTemplateSchema";
import { ISMSConfig, SMSProvider } from "../types/smsConfig.types";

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
  error?: string;
}

class SMSService {
  private config: ISMSConfig | null = null;

  /**
   * Get SMS configuration from database
   */
  private async getConfig(): Promise<ISMSConfig | null> {
    try {
      if (!this.config) {
        this.config = await SMSConfigModel.findOne({ enabled: true });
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
      const template = await SmsTemplateModel.findOne({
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
   * Replace variables in template content
   */
  private replaceVariables(
    content: string,
    variables: Record<string, string> = {}
  ): string {
    let processedContent = content;

    // Replace variables in format {{variable_name}} or {variable_name}
    Object.entries(variables).forEach(([key, value]) => {
      const regex1 = new RegExp(`{{${key}}}`, "g");
      const regex2 = new RegExp(`{${key}}`, "g");
      processedContent = processedContent.replace(regex1, value);
      processedContent = processedContent.replace(regex2, value);
    });

    // Add current date and time if not provided
    if (!variables.date_and_time) {
      const now = new Date();
      const dateTime = now.toLocaleString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      processedContent = processedContent.replace(
        /{{date_and_time}}/g,
        dateTime
      );
      processedContent = processedContent.replace(/{date_and_time}/g, dateTime);
    }

    return processedContent;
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
   * Send SMS via Custom API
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

      const method = customConfig.httpMethod || "GET";
      const numbersString = phoneNumbers.join(",");

      let requestOptions: RequestInit = {
        method: method,
        headers: {},
      };

      // Parse custom headers
      if (customConfig.headers) {
        try {
          const headers =
            typeof customConfig.headers === "string"
              ? JSON.parse(customConfig.headers)
              : customConfig.headers;
          requestOptions.headers = { ...requestOptions.headers, ...headers };
        } catch (e) {
          console.warn("Invalid headers format in config");
        }
      }

      // Parse parameters and replace placeholders
      let url = customConfig.apiUrl;
      let body = null;

      if (customConfig.parameters) {
        const params = customConfig.parameters
          .replace("{numbers}", numbersString)
          .replace("{mobile_number}", numbersString)
          .replace("{message}", encodeURIComponent(message))
          .replace("{sms_text}", encodeURIComponent(message))
          .replace("{api_key}", customConfig.apiKey || "")
          .replace("{sender_id}", customConfig.senderId || "");

        if (method === "GET") {
          url += (url.includes("?") ? "&" : "?") + params;
        } else {
          requestOptions.headers = {
            ...requestOptions.headers,
            "Content-Type": "application/x-www-form-urlencoded",
          };
          body = params;
        }
      }

      if (body) {
        requestOptions.body = body;
      }

      const response = await fetch(url, requestOptions);
      const result = await response.text();

      return {
        success: response.ok,
        message: response.ok
          ? "SMS sent successfully via Custom API"
          : "Failed to send SMS",
        data: result,
      };
    } catch (error) {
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
      await SmsTemplateModel.findOneAndUpdate(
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
}

// Export singleton instance
export const smsService = new SMSService();

// Export utility functions
export const sendSMS = (params: SendSMSParams) => smsService.sendSMS(params);
export const sendFollowupSMS = (params: SendSMSParams) =>
  smsService.sendFollowupSMS(params);
export const testSMS = (phoneNumber: string, message?: string) =>
  smsService.testSMS(phoneNumber, message);

export default smsService;
