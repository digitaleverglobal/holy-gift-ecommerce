import { ISupplier } from "../../supplier/types/supplier.types";

export interface PurchaseHistory {
  _id: string;
  purchase_id: string;
  purchase_invoice: string;
  supplier_name: string;
  payment_amount: number;
  payment_date: string;
  payment_method: "cash" | "bank" | "card" | "cheque";
  reference_number?: string;
  note?: string;
  created_by: string;
  created_at: string;
}

export interface IPayment {
  _id: string;
  supplier_id: ISupplier; // populated Supplier object
  payment_date: string; // ISO Date string
  amount: number;
  payment_note?: string;
  created_at: string; // ISO Date string
  updated_at: string; // ISO Date string
}
