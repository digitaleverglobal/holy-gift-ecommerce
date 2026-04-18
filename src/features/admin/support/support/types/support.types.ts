import mongoose, { type Document, Model } from "mongoose";

export type SupportStatus = "pending" | "inprogress" | "resolved" | "closed";
export type SupportPriority = "low" | "medium" | "high";

export interface ISupport extends Document {
  _id: mongoose.Types.ObjectId;
  ticket_number: string;
  support_category: mongoose.Types.ObjectId;
  title: string;
  customer_name: string;
  customer_number: string;
  customer_email: string;
  description: string;
  attachments: string[];
  status: SupportStatus;
  priority: SupportPriority;
  assign_by?: mongoose.Types.ObjectId;
  assign_to?: mongoose.Types.ObjectId;
  completed_by?: mongoose.Types.ObjectId;
  created_at: Date;
  updated_at: Date;
}

export interface ISupportModel extends Model<ISupport> {
  findByStatus(status: SupportStatus): Promise<ISupport[]>;
  findByPriority(priority: SupportPriority): Promise<ISupport[]>;
  findByCategory(categoryId: string): Promise<ISupport[]>;
  findAssignedTo(userId: string): Promise<ISupport[]>;
  generateTicketNumber(): Promise<string>;
}

export interface SupportResponse {
  id: string;
  ticket_number: string;
  support_category: {
    id: string;
    category_name: string;
  };
  title: string;
  customer_name: string;
  customer_number: string;
  customer_email: string;
  description: string;
  attachments: string[];
  status: SupportStatus;
  priority: SupportPriority;
  assign_by?: string; // Just store ObjectId as string for now
  assign_to?: string;
  completed_by?: string;
  created_at: string;
  updated_at: string;
}

export interface SupportSummary {
  total_tickets: number;
  pending_tickets: number;
  inprogress_tickets: number;
  resolved_tickets: number;
  closed_tickets: number;
  high_priority_tickets: number;
  tickets_by_category: Array<{
    category: string;
    count: number;
  }>;
  recent_tickets: number;
}
