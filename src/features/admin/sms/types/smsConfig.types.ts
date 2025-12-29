import mongoose from "mongoose";

export enum SMSProvider {
  BULK_SMS_DHAKA = "BULK_SMS_DHAKA",
  BULK_SMS_BD = "BULK_SMS_BD",
  SMS_IN_BD = "SMS_IN_BD",
  REVE_SMS = "REVE_SMS",
  SMSQ = "SMSQ",
  CUSTOM = "CUSTOM",
}

// Provider-specific credential interfaces
export interface IBulkSMSDhakaCredentials {
  apiKey: string;
}

export interface IBulkSMSBDCredentials {
  apiKey: string;
  senderId: string;
}

export interface ISMSInBDCredentials {
  apiKey: string;
  senderId: string; // Approved sender IDs: 8809617614969, 8809617614972
}

export interface IReveSMSCredentials {
  apiKey: string;
  secretKey: string;
  clientId?: string;
  senderId: string;
}

export interface ISMSQCredentials {
  apiKey: string;
  clientId: string;
  senderId: string;
}

export interface ICustomSMSCredentials {
  apiUrl: string;
  httpMethod: "GET" | "POST";
  parameters: string; // placeholders {sms_text}, {mobile_number}, {unique_id}, {api_key}, {sender_id}
  headers?: string;
}

// Base interface with nested provider configs
export interface ISMSConfigBase {
  enabled: boolean;
  provider: SMSProvider;
  sendFollowupSMS?: boolean;
  receive_sms_number: string;
  createdBy?: mongoose.Types.ObjectId;

  // Provider-specific configurations stored in separate objects
  bulkSmsDhakaConfig?: IBulkSMSDhakaCredentials;
  bulkSmsBdConfig?: IBulkSMSBDCredentials;
  smsInBdConfig?: ISMSInBDCredentials;
  reveSmsConfig?: IReveSMSCredentials;
  smsqConfig?: ISMSQCredentials;
  customConfig?: ICustomSMSCredentials;
}

// Provider-specific interfaces (for type safety when working with specific providers)
export interface IBulkSMSDhakaConfig extends ISMSConfigBase {
  provider: SMSProvider.BULK_SMS_DHAKA;
  bulkSmsDhakaConfig: IBulkSMSDhakaCredentials;
}

export interface IBulkSMSBDConfig extends ISMSConfigBase {
  provider: SMSProvider.BULK_SMS_BD;
  bulkSmsBdConfig: IBulkSMSBDCredentials;
}

export interface ISMSInBDConfig extends ISMSConfigBase {
  provider: SMSProvider.SMS_IN_BD;
  smsInBdConfig: ISMSInBDCredentials;
}

export interface IReveSMSConfig extends ISMSConfigBase {
  provider: SMSProvider.REVE_SMS;
  reveSmsConfig: IReveSMSCredentials;
}

export interface ISMSQConfig extends ISMSConfigBase {
  provider: SMSProvider.SMSQ;
  smsqConfig: ISMSQCredentials;
}

export interface ICustomSMSConfig extends ISMSConfigBase {
  provider: SMSProvider.CUSTOM;
  customConfig: ICustomSMSCredentials;
}

export type ISMSConfig =
  | IBulkSMSDhakaConfig
  | IBulkSMSBDConfig
  | ISMSInBDConfig
  | IReveSMSConfig
  | ISMSQConfig
  | ICustomSMSConfig;
