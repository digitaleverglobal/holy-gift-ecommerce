import { Document, Types } from "mongoose";

// Pure domain interface (no mongoose internals)
export interface ICustomer {
  name: string;
  phone: string;
  alternative_phone?: string;
  email?: string;
  joined: Date;
  status: "active" | "inactive" | "blocked" | "blacklisted";
  customer_tag?: Types.ObjectId;
  notes?: string;
  total_order: number;
  address: string;
  district: string;
  total_completed_order: number;
  createdAt: Date;
  updatedAt: Date;
}

// Document interface (adds _id and mongoose methods)
export interface ICustomerDoc extends ICustomer, Document {
  _id: Types.ObjectId;
}
