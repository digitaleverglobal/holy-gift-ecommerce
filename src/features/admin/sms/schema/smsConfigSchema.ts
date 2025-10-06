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

    // BULK_SMS_DHAKA
    apiKey: { type: String, default: "" },

    // BULK_SMS_BD
    senderId: { type: String, default: "Random" },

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
