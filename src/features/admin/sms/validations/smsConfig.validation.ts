import z from "zod";
import { SMSProvider } from "../types/smsConfig.types";

export const SMSConfigZod = z.discriminatedUnion("provider", [
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_DHAKA),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    apiKey: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_BD),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    apiKey: z.string(),
    senderId: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.CUSTOM),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    apiUrl: z.string().url(),
    httpMethod: z.enum(["GET", "POST"]),
    parameters: z.string(),
    headers: z.string().optional(),
  }),
]);

export const createSMSConfigSchema = z.discriminatedUnion("provider", [
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_DHAKA),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    apiKey: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_BD),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    apiKey: z.string(),
    senderId: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.CUSTOM),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    apiUrl: z.string().url(),
    httpMethod: z.enum(["GET", "POST"]),
    parameters: z.string(),
    headers: z.string().optional(),
  }),
]);

export const updateSMSConfigSchema = z.discriminatedUnion("provider", [
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_DHAKA),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    apiKey: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_BD),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    apiKey: z.string(),
    senderId: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.CUSTOM),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    apiUrl: z.string().url(),
    httpMethod: z.enum(["GET", "POST"]),
    parameters: z.string(),
    headers: z.string().optional(),
  }),
]);
