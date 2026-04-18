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
}

export interface IPaginationData {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}
