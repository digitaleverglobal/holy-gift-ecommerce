import mongoose, { Schema, Document, Types } from "mongoose";

export type CustomerStatus = "active" | "inactive" | "blocked" | "blacklisted";
export type BlockStatus = "none" | "auto_blocked" | "manually_blocked" | "permanent" | "whitelisted";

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
}

export interface ICustomerDoc extends ICustomer, Document {
  _id: Types.ObjectId;
  checkAndBlockIfNeeded(
    limiterSettings: any,
    context: { ip?: string; device_id?: string }
  ): Promise<boolean>;
}