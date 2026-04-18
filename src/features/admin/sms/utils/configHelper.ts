/**
 * Helper utilities to extract provider-specific configurations
 * from the unified SMS config structure
 */

import { ISMSConfig, SMSProvider } from "../types/smsConfig.types";

/**
 * Extract the credentials for the active provider from the config
 * This allows backward compatibility and clean provider implementation
 */
export function getActiveProviderCredentials(config: ISMSConfig | any): any {
  // Convert Mongoose document to plain object if needed
  const plainConfig = config.toJSON ? config.toJSON() : config;

  switch (plainConfig.provider) {
    case SMSProvider.BULK_SMS_DHAKA:
      return {
        apiKey: plainConfig.bulkSmsDhakaConfig?.apiKey || "",
      };

    case SMSProvider.BULK_SMS_BD:
      return {
        apiKey: plainConfig.bulkSmsBdConfig?.apiKey || "",
        senderId: plainConfig.bulkSmsBdConfig?.senderId || "",
      };

    case SMSProvider.SMS_IN_BD:
      return {
        apiKey: plainConfig.smsInBdConfig?.apiKey || "",
        senderId: plainConfig.smsInBdConfig?.senderId || "8809617614969",
      };

    case SMSProvider.REVE_SMS:
      return {
        apiKey: plainConfig.reveSmsConfig?.apiKey || "",
        secretKey: plainConfig.reveSmsConfig?.secretKey || "",
        clientId: plainConfig.reveSmsConfig?.clientId || "",
        senderId: plainConfig.reveSmsConfig?.senderId || "",
      };

    case SMSProvider.SMSQ:
      return {
        apiKey: plainConfig.smsqConfig?.apiKey || "",
        clientId: plainConfig.smsqConfig?.clientId || "",
        senderId: plainConfig.smsqConfig?.senderId || "",
      };

    case SMSProvider.CUSTOM:
      return {
        apiUrl: plainConfig.customConfig?.apiUrl || "",
        httpMethod: plainConfig.customConfig?.httpMethod || "GET",
        parameters: plainConfig.customConfig?.parameters || "",
        headers: plainConfig.customConfig?.headers || "",
      };

    default:
      return {};
  }
}

/**
 * Create a backward-compatible config object for existing provider implementations
 * This flattens the nested structure into the old format temporarily
 */
export function createBackwardCompatibleConfig(config: ISMSConfig | any): any {
  // Convert Mongoose document to plain object if needed
  const plainConfig = config.toJSON ? config.toJSON() : config;
  const credentials = getActiveProviderCredentials(plainConfig);

  return {
    ...plainConfig,
    ...credentials,
    // Ensure provider field is always present
    provider: plainConfig.provider,
  };
}
