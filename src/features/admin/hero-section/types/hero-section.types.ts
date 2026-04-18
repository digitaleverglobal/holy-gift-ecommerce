import mongoose, { Document } from "mongoose";

export interface IHeroSection extends Document {
  _id: mongoose.Types.ObjectId;
  banner_image: string;
  feature_product_1?: mongoose.Types.ObjectId;
  feature_product_2?: mongoose.Types.ObjectId;
  feature_product_3?: mongoose.Types.ObjectId;
  status: "active" | "inactive";
  created_at: Date;
  updated_at: Date;
}

export interface HeroSection {
  _id: string;
  banner_image: string;
  feature_product_1?: string;
  feature_product_2?: string;
  feature_product_3?: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
}

export interface HeroSectionSummaryResponse {
  success: boolean;
  data: {
    total_hero_sections: number;
    active_hero_sections: number;
    inactive_hero_sections: number;
    recent_hero_sections: number;
  };
  timestamp: string;
}

export interface HeroSectionsResponse {
  success: boolean;
  data: {
    hero_sections: HeroSection[];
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

export interface HeroSectionResponse {
  success: boolean;
  data: HeroSection;
  timestamp: string;
}

export interface HeroSectionDeleteResponse {
  success: boolean;
  data: {
    message: string;
  };
  timestamp: string;
}

export interface CreateHeroSectionRequest {
  banner_image?: string;
  feature_product_1?: string;
  feature_product_2?: string;
  feature_product_3?: string;
  status?: "active" | "inactive";
}

export interface UpdateHeroSectionRequest {
  banner_image?: string;
  feature_product_1?: string;
  feature_product_2?: string;
  feature_product_3?: string;
  status?: "active" | "inactive";
}

export interface HeroSectionFilters {
  search?: string;
  status?: "active" | "inactive";
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
}

export interface HeroSectionListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: "active" | "inactive";
  sort?: string;
  order?: "asc" | "desc";
  summary?: "true" | "false";
}
