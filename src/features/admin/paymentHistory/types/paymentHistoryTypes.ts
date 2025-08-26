import { Types } from "mongoose";

// ✅ TypeScript interface
export interface IPaymentHistory extends Document {
  supplier_id: Types.ObjectId;
  payment_date: Date;
  amount: number;
  payment_note?: string;
  created_at: Date;
  updated_at: Date;
}
