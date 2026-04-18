import mongoose, { Schema } from "mongoose";
import { ISMSConfig, SMSProvider } from "../types/smsConfig.types";

const smsConfigSchema = new Schema<ISMSConfig>(
  {
    enabled: { type: Boolean, required: true, default: true },
    provider: {
      type: String,
      enum: Object.values(SMSProvider),
      required: true,
    },
    sendFollowupSMS: { type: Boolean, default: false },
    receive_sms_number: { type: String, required: true },

    // Provider-specific nested configurations
    bulkSmsDhakaConfig: {
      type: {
        apiKey: { type: String, default: "" },
      },
      default: undefined,
    },

    bulkSmsBdConfig: {
      type: {
        apiKey: { type: String, default: "" },
        senderId: { type: String, default: "" },
      },
      default: undefined,
    },

    smsInBdConfig: {
      type: {
        apiKey: { type: String, default: "" },
        senderId: { type: String, default: "8809617614969" },
      },
      default: undefined,
    },

    reveSmsConfig: {
      type: {
        apiKey: { type: String, default: "" },
        secretKey: { type: String, default: "" },
        clientId: { type: String, default: "" },
        senderId: { type: String, default: "" },
      },
      default: undefined,
    },

    smsqConfig: {
      type: {
        apiKey: { type: String, default: "" },
        clientId: { type: String, default: "" },
        senderId: { type: String, default: "" },
      },
      default: undefined,
    },

    customConfig: {
      type: {
        apiUrl: { type: String, default: "" },
        httpMethod: { type: String, enum: ["GET", "POST"], default: "GET" },
        parameters: { type: String, default: "" },
        headers: { type: String, default: "" },
      },
      default: undefined,
    },
  },
  { timestamps: true }
);

const SMSConfigModel =
  mongoose.models.SMSConfig || mongoose.model("SMSConfig", smsConfigSchema);

export default SMSConfigModel;
