import mongoose, { type Document } from "mongoose";

export interface ISupplier extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  email?: string;
  address: string;
  phone: string;
  previous_due: number;
  created_at: Date;
  updated_at: Date;
}

export interface SupplierResponse {
  id: string;
  name: string;
  email?: string;
  address: string;
  phone: string;
  previous_due: number;
  created_at: string;
  updated_at: string;
}

// Supplier summary interface
export interface SupplierSummary {
  total_suppliers: number;
  total_due_amount: number;
  suppliers_with_due: number;
  recent_suppliers: number;
}
