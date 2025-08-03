import mongoose, { Document } from "mongoose";

export interface IAdminLoginLog extends Document {
  adminId: mongoose.Types.ObjectId;
  email: string;
  ip: string;
  userAgent: string;
  loggedInAt: Date;
}
