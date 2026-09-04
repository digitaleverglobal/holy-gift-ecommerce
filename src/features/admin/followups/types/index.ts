export interface IFollowUp {
  _id: string;
  customer_id: {
    _id: string;
    name: string;
    phone: string;
  };
  phone: string;
  schedule_date: string;
  delivered_at?: string;
  notes?: { text: string; added_by: string; added_at: string }[];
  customer_notes?: { text: string; added_by: string; added_at: string }[];
  status: "negative" | "done" | "listed";
  tag?: {
    _id: string;
    name: string;
  };
  order_items?: string[];
  sms_status?: "sent" | "pending" | "failed";
  sms_sent_at?: string;
  assigned_to?: {
    _id: string;
    name: string;
  };
  assigned_at?: string;
  created_at: string;
  updated_at: string;
  courier_history?: {
    mobile_number: string;
    total_parcels: number;
    total_delivered: number;
    total_cancel: number;
    apis: {
      Pathao: {
        total_parcels: number;
        total_delivered_parcels: number;
        total_cancelled_parcels: number;
      };
      Steadfast: {
        total_parcels: number;
        total_delivered_parcels: number;
        total_cancelled_parcels: number;
      };
      RedX: {
        total_parcels: number;
        total_delivered_parcels: number;
        total_cancelled_parcels: number;
      };
      Paperfly: {
        total_parcels: number;
        total_delivered_parcels: number;
        total_cancelled_parcels: number;
      };
    };
  };
  // Phase 5: Skip follow-up fields
  skip_followup?: boolean;
  skip_reason?: string;
  skip_date?: string;
  skip_created_by?: {
    _id: string;
    name: string;
  };
  // Phase 4: Birthday follow-up fields
  is_birthday_followup?: boolean;
  birthday_alert_sent?: boolean;
  birthday_alert_date?: string;
  // Phase 1: Order reference
  order_id?: string;
}

export interface IFollowUpFilters {
  followup_date_from?: string;
  followup_date_to?: string;
  delivered_at?: string;
  status?: string;
  product?: string;
  employee?: string;
  tag?: string;
  search?: string;
  page?: number;
  limit?: number;
  // Phase 6: Additional filters
  skip_followup?: string; // "all", "skipped", "active"
  is_birthday_followup?: string; // "all", "birthday", "regular"
}

export interface IPaginationData {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}
