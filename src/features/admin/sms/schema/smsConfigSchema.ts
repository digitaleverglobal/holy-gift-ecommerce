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

    // BULK_SMS_DHAKA & SMS_IN_BD (both use apiKey)
    apiKey: { type: String, default: "" },

    // REVE_SMS (uses apiKey, secretKey, and optionally clientId for balance check)
    secretKey: { type: String, default: "" },

    // SMSQ & REVE_SMS (both can use clientId)
    clientId: { type: String, default: "" },

    // BULK_SMS_BD & SMS_IN_BD & REVE_SMS & SMSQ (both use senderId)
    senderId: { type: String, default: "8809617614969" }, // Default approved sender ID for SMS in BD

    // CUSTOM
    apiUrl: { type: String, default: "" },
    httpMethod: { type: String, enum: ["GET", "POST"], default: "GET" },
    parameters: { type: String, default: "" },
    headers: { type: String, default: "" },
  },
  { timestamps: true }
);

const SMSConfigModel =
  mongoose.models.SMSConfig || mongoose.model("SMSConfig", smsConfigSchema);

export default SMSConfigModel;
