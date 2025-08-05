import mongoose, { Schema, type Document } from "mongoose";
import { IAdminLoginLog } from "../types/loginInfo.types";

const adminLoginLogSchema = new Schema<IAdminLoginLog>(
  {
    adminId: {
      type: Schema.Types.ObjectId,
      ref: "Admins",
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    ip: {
      type: String,
      required: true,
      trim: true,
    },
    userAgent: {
      type: String,
      required: false,
      trim: true,
    },
    loggedInAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (doc, ret) => {
        delete (ret as any).__v;
        return ret;
      },
    },
  }
);

// // Indexes
// adminLoginLogSchema.index({ email: 1 });
// adminLoginLogSchema.index({ loggedInAt: -1 });

export const AdminLoginLogModel =
  mongoose.models.AdminLoginLogs ||
  mongoose.model<IAdminLoginLog>("AdminLoginLogs", adminLoginLogSchema);
