import mongoose, { Schema, Document, Types } from "mongoose";

export type CustomerStatus = "active" | "inactive" | "blocked" | "blacklisted";
export type BlockStatus = "none" | "auto_blocked" | "manually_blocked" | "permanent" | "whitelisted";

// ═══════════════════════════════════════════════════════════════
// 🆕 NEW: Complaint Types
// ═══════════════════════════════════════════════════════════════

export interface ICustomerComplaintHistory {
  ticket_number: string;
  ticket_type: "fcr" | "complaint";
  complaint_type?: string; // Category name
  status: string;
  created_at: Date;
  resolved_at?: Date;
  sla_met?: boolean;
  escalation_level?: number;
  customer_satisfied?: boolean;
}

export interface ICustomerComplaintStats {
  total_complaints: number;
  open_complaints: number;
  resolved_complaints: number;
  escalated_complaints: number;
  fcr_count: number;
  last_complaint_date?: Date;
  avg_resolution_time_hours?: number;
  sla_breach_count: number;
}

export interface IBlockInfo {
  status: BlockStatus;
  reason?: string;
  ip_address?: string;
  device_id?: string;
  phone_number?: string;
  blocked_at?: Date | null;
  unblock_at?: Date | null;
  blocked_by?: Types.ObjectId | null; // Admin ref
  notes?: string;
}

export interface ICustomerOffer {
  title: string;
  description?: string;
  offer_type: "percentage" | "value" | "free_delivery";
  value: number;
  validity?: number; // in hours
  products: Types.ObjectId[]; // Array of product IDs
  offer_image?: string; // Optional offer image URL
  expires_at?: Date; // Calculated expiration date based on validity
  created_at: Date;
  source_product_id: Types.ObjectId; // The product that was purchased to get this offer
}

export interface ICustomer {
  name: string;
  phone: string;
  alternative_phone?: string;
  email?: string;
  joined: Date;
  status: CustomerStatus;
  customer_tag?: Types.ObjectId;
  notes?: string;
  total_order: number;
  total_completed_order: number;
  address: string;
  district: string;
  createdAt: Date;
  updatedAt: Date;

  // Auto-block system
  is_whitelisted?: boolean;
  last_orders?: { time: Date; ip?: string; device_id?: string }[];
  block_info?: IBlockInfo;

  // Customer offers
  offers?: ICustomerOffer[];

  // ═══════════════════════════════════════════════════════════════
  // 🆕 NEW: Complaint Tracking
  // ═══════════════════════════════════════════════════════════════
  complaint_stats?: ICustomerComplaintStats;
  complaint_history?: ICustomerComplaintHistory[];
  risk_score?: number;
  vip_customer?: boolean;

  // ═══════════════════════════════════════════════════════════════
  // 🆕 NEW: Birthday Tracking
  // ═══════════════════════════════════════════════════════════════
  date_of_birth?: Date;
}

export interface ICustomerDoc extends ICustomer, Document {
  _id: Types.ObjectId;
  checkAndBlockIfNeeded(
    limiterSettings: any,
    context: { ip?: string; device_id?: string }
  ): Promise<boolean>;
}