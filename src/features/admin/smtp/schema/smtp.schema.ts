import mongoose, { Schema } from "mongoose";
import { ISMTPConfig } from "../types/smtp.type";

const smtpConfigSchema = new Schema<ISMTPConfig>(
  {
    host: {
      type: String,
      required: true,
      default: "smtp.example.com",
    },
    port: {
      type: Number,
      required: true,
      default: 587,
    },
    secure: {
      type: Boolean,
      required: true,
      default: false, // true for port 465, false for others
    },
    auth: {
      user: {
        type: String,
        required: true,
      },
      pass: {
        type: String,
        required: true,
      },
    },
    from_name: {
      type: String,
      required: true,
    },
    from_email: {
      type: String,
      required: true,
    },
    reply_to: {
      type: String,
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    created_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admins", // Change to your admin model if needed
    },
  },
  {
    timestamps: true,
  }
);

const SMTPConfigModel =
  mongoose.models.SMTPConfig || mongoose.model("SMTPConfig", smtpConfigSchema);

export default SMTPConfigModel;
