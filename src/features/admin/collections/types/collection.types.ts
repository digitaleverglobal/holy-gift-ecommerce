import mongoose from "mongoose";

export interface ICollection extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  cover_photo?: string;
  status: "active" | "inactive";
  created_at: Date;
  updated_at: Date;
}
