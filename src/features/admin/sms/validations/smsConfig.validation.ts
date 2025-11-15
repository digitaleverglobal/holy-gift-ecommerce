import z from "zod";
import { SMSProvider } from "../types/smsConfig.types";

export const SMSConfigZod = z.discriminatedUnion("provider", [
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_DHAKA),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiKey: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_BD),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiKey: z.string(),
    senderId: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.SMS_IN_BD),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiKey: z.string(),
    senderId: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.CUSTOM),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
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
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiKey: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.BULK_SMS_BD),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiKey: z.string(),
    senderId: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.SMS_IN_BD),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiKey: z.string(),
    senderId: z.string(),
  }),
  z.object({
    provider: z.literal(SMSProvider.CUSTOM),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiUrl: z.string().url(),
    httpMethod: z.enum(["GET", "POST"]),
    parameters: z.string(),
    headers: z.string().optional(),
  }),
]);

export const updateSMSConfigSchema = z.discriminatedUnion("provider", [
  z.object({
    _id: z.string(),
    provider: z.literal(SMSProvider.BULK_SMS_DHAKA),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiKey: z.string(),
  }),
  z.object({
    _id: z.string(),
    provider: z.literal(SMSProvider.BULK_SMS_BD),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiKey: z.string(),
    senderId: z.string(),
  }),
  z.object({
    _id: z.string(),
    provider: z.literal(SMSProvider.SMS_IN_BD),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiKey: z.string(),
    senderId: z.string(),
  }),
  z.object({
    _id: z.string(),
    provider: z.literal(SMSProvider.CUSTOM),
    enabled: z.boolean(),
    sendFollowupSMS: z.boolean().optional(),
    receive_sms_number: z.string().min(1, "Receive SMS number is required"),
    apiUrl: z.string().url(),
    httpMethod: z.enum(["GET", "POST"]),
    parameters: z.string(),
    headers: z.string().optional(),
  }),
]);
