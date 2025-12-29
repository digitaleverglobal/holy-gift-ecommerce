import SMSConfigModel from "../schema/smsConfigSchema";
import SmsTemplateModel from "../schema/SmsTemplateSchema";
import { ISMSConfig, SMSProvider } from "../types/smsConfig.types";
import {
  SendSMSParams,
  SMSResponse,
  TemplateVariables,
} from "../types/smsTemplate.types";

// Import modular utilities
import { TemplateProcessor } from "./templateProcessor";
import { SMSProviderFactory } from "./smsProviders";
import { createBackwardCompatibleConfig } from "./configHelper";

class SMSService {
  private config: ISMSConfig | null = null;
  private templateProcessor: TemplateProcessor;

  constructor() {
    // Initialize template processor (handles Handlebars helpers automatically)
    this.templateProcessor = new TemplateProcessor();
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
   * Replace variables in template content using TemplateProcessor
   */
  private replaceVariables(
    content: string,
    variables: Record<string, any> = {}
  ): string {
    // Convert Record<string, string> to TemplateVariables for better type support
    const templateVariables: TemplateVariables = variables;
    return this.templateProcessor.processTemplate(content, templateVariables);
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
      const { templateKey, phoneNumber, variables, customMessage } = params;

      // Get configuration
      const config = await this.getConfig();
      if (!config) {
        return {
          success: false,
          message: "SMS service is not configured or disabled",
        };
      }

      // Use phoneNumber from params or fallback to config.receive_sms_number
      const targetPhoneNumber = phoneNumber || config.receive_sms_number;
      if (!targetPhoneNumber) {
        return {
          success: false,
          message:
            "No phone number provided and no receive_sms_number configured",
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
      const phoneNumbers = Array.isArray(targetPhoneNumber)
        ? targetPhoneNumber
        : [targetPhoneNumber];

      if (phoneNumbers.length === 0) {
        return {
          success: false,
          message: "No phone numbers provided",
        };
      }

      // Send SMS using provider factory
      try {
        console.log("SMS Service - Sending SMS:", {
          provider: config.provider,
          phoneNumbers: phoneNumbers.length,
          messageLength: message.length,
          hasTemplate: !!templateKey,
        });

        // Create backward compatible config for providers
        const compatibleConfig = createBackwardCompatibleConfig(config);

        console.log("SMS Service - Compatible Config:", {
          provider: compatibleConfig.provider,
          hasApiKey: !!compatibleConfig.apiKey,
          hasClientId: !!compatibleConfig.clientId,
          hasSenderId: !!compatibleConfig.senderId,
        });

        const smsProvider = SMSProviderFactory.createProvider(compatibleConfig);
        const result = await smsProvider.sendSMS(phoneNumbers, message);

        console.log("SMS Service - Send Result:", {
          success: result.success,
          message: result.message,
          hasData: !!result.data,
        });

        // Update template usage count if successful and template was used
        if (result.success && templateKey) {
          await this.updateTemplateUsage(templateKey);
        }

        return result;
      } catch (error) {
        return {
          success: false,
          message: `Provider error: ${
            error instanceof Error ? error.message : "Unknown error"
          }`,
          error,
        };
      }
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
    phoneNumber?: string,
    message: string = "Test SMS from your application"
  ): Promise<SMSResponse> {
    return this.sendSMS({
      templateKey: "",
      phoneNumber,
      customMessage: message,
    });
  }

  /**
   * Check SMS balance using provider
   */
  async checkBalance(): Promise<SMSResponse> {
    try {
      const config = await this.getConfig();
      if (!config) {
        return {
          success: false,
          message: "SMS service is not configured",
        };
      }

      // Create backward compatible config for providers
      const compatibleConfig = createBackwardCompatibleConfig(config);
      const smsProvider = SMSProviderFactory.createProvider(compatibleConfig);

      // Check if provider supports balance checking
      if (
        "checkBalance" in smsProvider &&
        typeof smsProvider.checkBalance === "function"
      ) {
        return await smsProvider.checkBalance();
      } else {
        return {
          success: false,
          message: "Balance check not supported by this provider",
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
   * Check SMS delivery status using provider
   */
  async checkDeliveryStatus(smsId: string): Promise<SMSResponse> {
    try {
      const config = await this.getConfig();
      if (!config) {
        return {
          success: false,
          message: "SMS service is not configured",
        };
      }

      if (!smsId) {
        return {
          success: false,
          message: "SMS ID is required",
        };
      }

      // Create backward compatible config for providers
      const compatibleConfig = createBackwardCompatibleConfig(config);
      const smsProvider = SMSProviderFactory.createProvider(compatibleConfig);

      // Check if provider supports delivery status checking
      if (
        "checkDeliveryStatus" in smsProvider &&
        typeof smsProvider.checkDeliveryStatus === "function"
      ) {
        return await smsProvider.checkDeliveryStatus(smsId);
      } else {
        return {
          success: false,
          message: "Delivery status check not supported by this provider",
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
}

// Export singleton instance
export const smsService = new SMSService();

// Export utility functions
export const sendSMS = (params: SendSMSParams) => smsService.sendSMS(params);
export const sendFollowupSMS = (params: SendSMSParams) =>
  smsService.sendFollowupSMS(params);
export const testSMS = (phoneNumber?: string, message?: string) =>
  smsService.testSMS(phoneNumber, message);
export const checkSMSBalance = () => smsService.checkBalance();
export const checkSMSDeliveryStatus = (smsId: string) =>
  smsService.checkDeliveryStatus(smsId);

export default smsService;
