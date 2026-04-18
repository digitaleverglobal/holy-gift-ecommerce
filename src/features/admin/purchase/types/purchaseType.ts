import mongoose, { Document } from "mongoose";

// Define TypeScript interface
export interface IPurchase extends Document {
  supplier_id: mongoose.Types.ObjectId;
  purchase_date: Date;
  invoice_no: string;
  product_total: number;
  discount_amount: number;
  supplier_payable_amount: number;
  supplier_paid_amount: number;
  supplier_due_now: number;
  supplier_total_due: number;
  other_cost: number;
  grand_total: number;
  purchase_note?: string;
  created_at: Date;
  updated_at: Date;
}

export interface IPurchaseItem extends Document {
  purchase_id: mongoose.Types.ObjectId;
  product_variant_id: mongoose.Types.ObjectId;
  unit_cost: number;
  purchase_unit: number;
  subtotal: number;
  created_at: Date;
  updated_at: Date;
}
