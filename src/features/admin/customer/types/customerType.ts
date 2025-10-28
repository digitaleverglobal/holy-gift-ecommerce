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
  unblocked_at?: Date | null;
  blocked_by?: Types.ObjectId | null; // Admin ref
  notes?: string;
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
}

export interface ICustomerDoc extends ICustomer, Document {
  _id: Types.ObjectId;
  checkAndBlockIfNeeded(
    limiterSettings: any,
    context: { ip?: string; device_id?: string }
  ): Promise<boolean>;
}