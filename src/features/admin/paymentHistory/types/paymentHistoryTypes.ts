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
// types/purchaseHistory.types.ts

export interface PaymentHistory {
  _id: string;
  supplier_id: string | Supplier;
  payment_date: string;
  amount: number;
  payment_note: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePaymentHistoryData {
  supplier_id: string;
  payment_date: string;
  amount: number;
  payment_note: string;
}

export interface UpdatePaymentHistoryData {
  payment_date: string;
  amount: number;
  payment_note: string;
}

export interface PaymentHistoryResponse {
  success: boolean;
  data: {
    payments: PaymentHistory[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters?: {
      search?: string;
      supplier_id?: string;
      start_date?: string;
      end_date?: string;
    };
  };
  timestamp: string;
}

export interface PaymentHistorySummaryResponse {
  success: boolean;
  data: {
    total_payments: number;
    total_amount: number;
    recent_payments: number;
  };
  timestamp: string;
}

// Supplier interface (reused from purchase types)
interface Supplier {
  _id: string;
  name: string;
  email: string;
  address: string;
  phone: number;
  previous_due: number;
  created_at: string;
  updated_at: string;
}
