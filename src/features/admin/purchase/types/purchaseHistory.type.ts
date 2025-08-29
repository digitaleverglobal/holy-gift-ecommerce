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
