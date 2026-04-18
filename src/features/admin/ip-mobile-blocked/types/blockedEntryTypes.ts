import { IBlockedEntry } from "../schema/blockedEntryModel";

// API Response types
export interface BlockedEntryResponse {
  success: boolean;
  message?: string;
  data?: IBlockedEntry | IBlockedEntry[];
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    limit: number;
  };
}

// Table column definitions
export interface BlockedEntryTableData {
  _id: string;
  type: "ip" | "mobile";
  value: string;
  note?: string;
  createdAt: Date;
  updatedAt?: Date;
  createdBy?: {
    _id: string;
    name?: string;
    email?: string;
  };
}

// Form data types
export interface CreateBlockedEntryFormData {
  type: "ip" | "mobile";
  value: string;
  note?: string;
}

export interface UpdateBlockedEntryFormData {
  type?: "ip" | "mobile";
  value?: string;
  note?: string;
}

// Search and filter types
export interface BlockedEntryFilters {
  search?: string;
  type?: "ip" | "mobile";
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "type" | "value";
  sortOrder?: "asc" | "desc";
}

// Constants
export const BLOCKED_ENTRY_TYPES = [
  { value: "ip", label: "IP Address" },
  { value: "mobile", label: "Mobile Number" },
] as const;

export const TABLE_COLUMNS = [
  { key: "type", label: "Type", sortable: true },
  { key: "value", label: "IP/Mobile", sortable: true },
  { key: "note", label: "Note", sortable: false },
  { key: "createdAt", label: "Added Date", sortable: true },
  { key: "createdBy", label: "Added By", sortable: false },
  { key: "actions", label: "Actions", sortable: false },
] as const;

// Re-export model interface
export type { IBlockedEntry };
