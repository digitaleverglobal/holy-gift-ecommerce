import mongoose, { type Document } from "mongoose";

export interface IRole extends Document {
  _id: mongoose.Types.ObjectId;
  role_name: string;
  permissions: mongoose.Types.ObjectId[];
  slug: string;
  status: "active" | "inactive";
  created_at: Date;
  updated_at: Date;
}
