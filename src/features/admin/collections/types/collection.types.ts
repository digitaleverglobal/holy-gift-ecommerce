import mongoose from "mongoose";

export interface ICollection extends Document {
  _id: mongoose.Types.ObjectId | string;
  title: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  cover_photo?: string;
  status: "active" | "inactive";
  created_at: Date | string;
  updated_at: Date | string;
  __v: number;
}
export interface Collection {
  _id: string | mongoose.Types.ObjectId;
  title: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  cover_photo?: string;
  status: "active" | "inactive";
  created_at: string | Date;
  updated_at: string | Date;
  __v: number;
}

export interface CollectionFilters {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  status?: string;
  search?: string;
  summary?: boolean;
}

export interface CollectionResponse {
  success: boolean;
  data: {
    collections: Collection[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
    filters: {
      search: string | null;
      status: string | null;
    };
  };
  timestamp: string;
}
export interface CollectionPartialResponse {
  collections: Collection[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  filters: {
    search: string | null;
    status: string | null;
  };
}

export interface CollectionStatsResponse {
  success: boolean;
  data: {
    total_collections: number;
    active_collections: number;
    inactive_collections: number;
    recent_collections: number;
  };
  timestamp: string;
}

export interface CollectionByIdResponse {
  success: boolean;
  data: Collection;
  timestamp: string;
}
