import { Types } from "mongoose";

// Define TypeScript interface
export interface IPurchase extends Document {
  product_variant_id: Types.ObjectId;
  supplier_id: Types.ObjectId;
  purchase_date: Date;
  invoice_no: number;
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
