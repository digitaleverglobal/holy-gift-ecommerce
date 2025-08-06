import mongoose, { Document } from "mongoose";

export interface ICampaign extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  photo?: string;
  cover_photo?: string;
  status: "active" | "inactive";
  created_at: Date;
  updated_at: Date;
}
