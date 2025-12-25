import mongoose from "mongoose";

export enum SMSProvider {
  BULK_SMS_DHAKA = "BULK_SMS_DHAKA",
  BULK_SMS_BD = "BULK_SMS_BD",
  SMS_IN_BD = "SMS_IN_BD",
  REVE_SMS = "REVE_SMS",
  SMSQ = "SMSQ",
  CUSTOM = "CUSTOM",
}

// Base interface
export interface ISMSConfigBase {
  enabled: boolean;
  provider: SMSProvider;
  sendFollowupSMS?: boolean;
  receive_sms_number: string; // Required for all configurations
  createdBy?: mongoose.Types.ObjectId;
}

// Provider-specific interfaces
export interface IBulkSMSDhakaConfig extends ISMSConfigBase {
  provider: SMSProvider.BULK_SMS_DHAKA;
  apiKey: string;
}

export interface IBulkSMSBDConfig extends ISMSConfigBase {
  provider: SMSProvider.BULK_SMS_BD;
  apiKey: string;
  senderId: string;
}

export interface ISMSInBDConfig extends ISMSConfigBase {
  provider: SMSProvider.SMS_IN_BD;
  apiKey: string;
  senderId: string; // Approved sender IDs: 8809617614969, 8809617614972
}

export interface IReveSMSConfig extends ISMSConfigBase {
  provider: SMSProvider.REVE_SMS;
  apiKey: string;
  secretKey: string;
  senderId: string;
}

export interface ISMSQConfig extends ISMSConfigBase {
  provider: SMSProvider.SMSQ;
  apiKey: string;
  clientId: string;
  senderId: string;
}

export interface ICustomSMSConfig extends ISMSConfigBase {
  provider: SMSProvider.CUSTOM;
  apiUrl: string;
  httpMethod: "GET" | "POST";
  parameters: string; // placeholders {sms_text}, {mobile_number}, {unique_id}, {api_key}, {sender_id}
  headers?: Record<string, string>;
  // Optional fields for providers that need API keys or sender IDs
  apiKey?: string;
  senderId?: string;
}

export type ISMSConfig =
  | IBulkSMSDhakaConfig
  | IBulkSMSBDConfig
  | ISMSInBDConfig
  | IReveSMSConfig
  | ISMSQConfig
  | ICustomSMSConfig;
