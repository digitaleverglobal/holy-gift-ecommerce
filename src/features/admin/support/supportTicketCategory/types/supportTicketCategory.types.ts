import mongoose, { type Document, Model } from "mongoose";

export type SupportTicketCategoryStatus = "active" | "inactive";

export interface ISupportTicketCategory extends Document {
  _id: mongoose.Types.ObjectId;
  category_name: string;
  status: SupportTicketCategoryStatus;
  created_at: Date;
  updated_at: Date;
}

export interface ISupportTicketCategoryModel
  extends Model<ISupportTicketCategory> {
  findActive(): Promise<ISupportTicketCategory[]>;
  findByName(name: string): Promise<ISupportTicketCategory | null>;
}

export interface SupportTicketCategoryResponse {
  id: string;
  category_name: string;
  status: SupportTicketCategoryStatus;
  created_at: string;
  updated_at: string;
}

export interface SupportTicketCategorySummary {
  total_categories: number;
  active_categories: number;
  inactive_categories: number;
  recent_categories: number;
}
