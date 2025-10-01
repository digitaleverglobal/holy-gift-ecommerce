import { NOTE_TYPES, NOTE_STATUS } from "../schema/noteSchema";

// Base interfaces for notes - Simplified
export interface IOrderNoteBase {
  _id: string;
  order_id: string;
  note_type: (typeof NOTE_TYPES)[number];
  content: string;
  status: (typeof NOTE_STATUS)[number];

  // User tracking
  created_by: string;
  updated_by?: string;

  createdAt: string;
  updatedAt: string;
}

// Populated note interface with user details
export interface IOrderNotePopulated extends IOrderNoteBase {
  creator: {
    _id: string;
    name: string;
    email?: string;
    avatar?: string;
  };
  updater?: {
    _id: string;
    name: string;
    email?: string;
    avatar?: string;
  };
}

// API request interfaces - Simplified
export interface ICreateOrderNoteRequest {
  order_id: string;
  note_type: (typeof NOTE_TYPES)[number];
  content: string;
  status?: (typeof NOTE_STATUS)[number];
}

export interface IUpdateOrderNoteRequest {
  content?: string;
  status?: (typeof NOTE_STATUS)[number];
}

// API response interfaces
export interface IOrderNoteResponse {
  success: boolean;
  data: IOrderNotePopulated;
  message: string;
}

export interface IOrderNotesListResponse {
  success: boolean;
  data: {
    notes: IOrderNotePopulated[];
    total: number;
    page: number;
    limit: number;
    hasMore: boolean;
  };
  message: string;
}

export interface IOrderNotesSummaryResponse {
  success: boolean;
  data: {
    summary: Array<{
      note_type: string;
      count: number;
      latest: string;
    }>;
    total_notes: number;
  };
  message: string;
}

// Query interfaces - Simplified
export interface IOrderNotesQuery {
  order_id: string;
  note_type?: (typeof NOTE_TYPES)[number];
  status?: (typeof NOTE_STATUS)[number];
  created_by?: string;
  search?: string;
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
  sort_by?: "createdAt" | "updatedAt";
  sort_order?: "asc" | "desc";
}

// Form interfaces for React components - Simplified
export interface IOrderNoteFormData {
  content: string;
  note_type: (typeof NOTE_TYPES)[number];
}

export interface INoteComponentProps {
  notes: IOrderNotePopulated[];
  onAddNote: (note: ICreateOrderNoteRequest) => Promise<void>;
  onEditNote?: (
    noteId: string,
    updates: IUpdateOrderNoteRequest
  ) => Promise<void>;
  onDeleteNote?: (noteId: string) => Promise<void>;
  onArchiveNote?: (noteId: string) => Promise<void>;
  onResolveNote?: (noteId: string) => Promise<void>;
  isLoading?: boolean;
  canEdit?: boolean;
  canDelete?: boolean;
  showInternal?: boolean;
  currentUserId?: string;
  orderStatus?: string;
}

// Utility types for specific note types - Use IOrderNote prefix to avoid conflicts
export type IOrderNoteType = IOrderNotePopulated & { note_type: "order_note" };
export type IStaffNoteType = IOrderNotePopulated & { note_type: "staff_note" };
export type IPackagingNoteType = IOrderNotePopulated & {
  note_type: "packaging_note";
};
export type ICustomerNoteType = IOrderNotePopulated & {
  note_type: "customer_note";
};
export type IReturnNoteType = IOrderNotePopulated & {
  note_type: "return_note";
};
export type IPaymentNoteType = IOrderNotePopulated & {
  note_type: "payment_note";
};
export type ICourierNoteType = IOrderNotePopulated & {
  note_type: "courier_note";
};
export type IStatusNoteType = IOrderNotePopulated & {
  note_type: "status_note";
};
export type ISystemNoteType = IOrderNotePopulated & {
  note_type: "system_note";
};

// Constants for UI components
export const NOTE_TYPE_LABELS: Record<(typeof NOTE_TYPES)[number], string> = {
  order_note: "Order Note",
  staff_note: "Staff Note",
  packaging_note: "Packing Note",
  customer_note: "Customer Note",
  return_note: "Return Note",
  payment_note: "Payment Note",
  courier_note: "Courier Note",
  status_note: "Status Note",
  // system_note: "System Note",
  // admin_note: "Admin Note",
  follow_up_note: "Follow-up Note",
  complaint_note: "Complaint Note",
  delivery_note: "Delivery Note",
  special_note: "Special Note",
};

export const NOTE_TYPE_COLORS: Record<(typeof NOTE_TYPES)[number], string> = {
  order_note: "bg-gray-100 text-gray-800",
  staff_note: "bg-blue-100 text-blue-800",
  packaging_note: "bg-orange-100 text-orange-800",
  customer_note: "bg-green-100 text-green-800",
  return_note: "bg-red-100 text-red-800",
  payment_note: "bg-emerald-100 text-emerald-800",
  courier_note: "bg-purple-100 text-purple-800",
  status_note: "bg-indigo-100 text-indigo-800",
  // system_note: "bg-slate-100 text-slate-800",
  // admin_note: "bg-yellow-100 text-yellow-800",
  follow_up_note: "bg-pink-100 text-pink-800",
  complaint_note: "bg-red-100 text-red-800",
  delivery_note: "bg-cyan-100 text-cyan-800",
  special_note: "bg-violet-100 text-violet-800",
};

// Export the constants from the schema
export { NOTE_TYPES, NOTE_STATUS } from "../schema/noteSchema";
