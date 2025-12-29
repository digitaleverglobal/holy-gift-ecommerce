import z from "zod";
import { SMSProvider } from "../types/smsConfig.types";

// Define shared base fields
const baseConfigFields = {
  enabled: z.boolean(),
  sendFollowupSMS: z.boolean().optional(),
  receive_sms_number: z.string().min(1, "Receive SMS number is required"),
};

// Define optional provider-specific configs (for storing all provider credentials)
const optionalProviderConfigs = {
  bulkSmsDhakaConfig: z
    .object({
      apiKey: z.string().default(""),
    })
    .optional(),
  bulkSmsBdConfig: z
    .object({
      apiKey: z.string().default(""),
      senderId: z.string().default(""),
    })
    .optional(),
  smsInBdConfig: z
    .object({
      apiKey: z.string().default(""),
      senderId: z.string().default("8809617614969"),
    })
    .optional(),
  reveSmsConfig: z
    .object({
      apiKey: z.string().default(""),
      secretKey: z.string().default(""),
      clientId: z.string().optional().default(""),
      senderId: z.string().default(""),
    })
    .optional(),
  smsqConfig: z
    .object({
      apiKey: z.string().default(""),
      clientId: z.string().default(""),
      senderId: z.string().default(""),
    })
    .optional(),
  customConfig: z
    .object({
      apiUrl: z.string().default(""),
      httpMethod: z.enum(["GET", "POST"]).default("GET"),
      parameters: z.string().default(""),
      headers: z.string().optional().default(""),
    })
    .optional(),
};

export const updateSMSConfigSchema = z.discriminatedUnion("provider", [
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_DHAKA),
    ...baseConfigFields,
    bulkSmsDhakaConfig: z.object({
      apiKey: z.string().min(1, "API Key is required"),
    }),
    ...optionalProviderConfigs,
  }),
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_BD),
    ...baseConfigFields,
    bulkSmsBdConfig: z.object({
      apiKey: z.string().min(1, "API Key is required"),
      senderId: z.string().min(1, "Sender ID is required"),
    }),
    ...optionalProviderConfigs,
  }),
  z.object({
    provider: z.literal(SMSProvider.SMS_IN_BD),
    ...baseConfigFields,
    smsInBdConfig: z.object({
      apiKey: z.string().min(1, "API Key is required"),
      senderId: z.string().min(1, "Sender ID is required"),
    }),
    ...optionalProviderConfigs,
  }),
  z.object({
    provider: z.literal(SMSProvider.REVE_SMS),
    ...baseConfigFields,
    reveSmsConfig: z.object({
      apiKey: z.string().min(1, "API Key is required"),
      secretKey: z.string().min(1, "Secret Key is required"),
      clientId: z.string().optional(),
      senderId: z.string().min(1, "Sender ID is required"),
    }),
    ...optionalProviderConfigs,
  }),
  z.object({
    provider: z.literal(SMSProvider.SMSQ),
    ...baseConfigFields,
    smsqConfig: z.object({
      apiKey: z.string().min(1, "API Key is required"),
      clientId: z.string().min(1, "Client ID is required"),
      senderId: z.string().min(1, "Sender ID is required"),
    }),
    ...optionalProviderConfigs,
  }),
  z.object({
    provider: z.literal(SMSProvider.CUSTOM),
    ...baseConfigFields,
    customConfig: z.object({
      apiUrl: z.string().url("Please enter a valid URL"),
      httpMethod: z.enum(["GET", "POST"]),
      parameters: z.string().min(1, "Parameters are required"),
      headers: z.string().optional(),
    }),
    ...optionalProviderConfigs,
  }),
]);

export type UpdateSMSConfigInput = z.infer<typeof updateSMSConfigSchema>;
