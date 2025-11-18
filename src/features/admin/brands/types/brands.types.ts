import mongoose from "mongoose";

export interface IBrand extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  status: "active" | "inactive";
  created_at: Date;
  updated_at: Date;
}
export interface Brand {
  _id: string;
  title: string;
  slug: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
  productCount?: number;
}

export interface BrandSummaryResponse {
  success: boolean;
  data: {
    total_brands: number;
    active_brands: number;
    inactive_brands: number;
    recent_brands: number;
  };
  timestamp: string;
}
export interface BrandsResponse {
  success: boolean;
  data: {
    brands: Brand[];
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
export interface BrandsPartialResponse {
  brands: Brand[];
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
export interface Brand {
  _id: string;
  title: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface BrandsResponse {
  success: boolean;
  data: {
    brands: Brand[];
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

export interface BrandSummaryResponse {
  success: boolean;
  data: {
    total_brands: number;
    active_brands: number;
    inactive_brands: number;
    recent_brands: number;
  };
  timestamp: string;
}

export interface Brand {
  _id: string;
  title: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface BrandsResponse {
  success: boolean;
  data: {
    brands: Brand[];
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

export interface BrandSummaryResponse {
  success: boolean;
  data: {
    total_brands: number;
    active_brands: number;
    inactive_brands: number;
    recent_brands: number;
  };
  timestamp: string;
}

export interface CreateBrandData {
  title: string;
  slug: string;
  translation?: string;
  priority: number;
  description?: string;
  image?: string;
  status: "active" | "inactive";
}

export interface UpdateBrandData {
  title?: string;
  slug?: string;
  translation?: string;
  priority?: number;
  description?: string;
  image?: string;
  status?: "active" | "inactive";
}
