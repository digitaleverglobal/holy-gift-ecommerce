import mongoose, { Schema } from "mongoose";
import { ICourierCredential, CourierType } from "../types/courier-credential.types";

const courierCredentialSchema = new Schema<ICourierCredential>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
      index: true,
    },
    courier: {
      type: String,
      enum: {
        values: ["pathao", "steadfast", "redx", "paperfly"],
        message: "Courier must be one of: pathao, steadfast, redx, paperfly",
      },
      required: true,
    },
    credentials: {
      type: Schema.Types.Mixed,
      required: true,
    },
    authData: {
      accessToken: String,
      cookies: {
        type: Map,
        of: String,
      },
      csrfToken: String,
      expiresAt: Date,
      lastAuthenticatedAt: Date,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        // Use bracket notation to avoid TypeScript errors with delete operator
        const { __v, credentials, ...rest } = ret;
        return rest;
      },
    },
  }
);

courierCredentialSchema.index({ userId: 1, courier: 1 }, { unique: true });

courierCredentialSchema.methods.isAuthExpired = function (): boolean {
  if (!this.authData?.expiresAt) return true;
  return new Date() > this.authData.expiresAt;
};

export const CourierCredentialModel =
  mongoose.models.CourierCredential ||
  mongoose.model<ICourierCredential>("CourierCredential", courierCredentialSchema);
