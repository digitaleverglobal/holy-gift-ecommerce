import mongoose, { type Document } from "mongoose";

export interface IPermission extends Document {
  _id: mongoose.Types.ObjectId;
  feature_name: string;
  permission_code: string;
  permission: string;
  created_at: Date;
  updated_at: Date;
}
