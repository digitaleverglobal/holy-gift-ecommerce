import mongoose, { Document } from "mongoose";

export interface ICampaign extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  photo?: string;
  cover_photo?: string;
  status: "active" | "inactive";
  created_at: Date;
  updated_at: Date;
}
// export interface Campaign {
//   id: string;
//   title: string;
//   translation: string;
//   priority: number;
//   description: string;
//   campaignImage: string;
//   coverImage: string;
//   status: "active" | "private";
//   createdAt: string;
//   updatedAt: string;
//   createdBy: string;
//   views: number;
//   clicks: number;
//   conversions: number;
// }
export interface Campaign {
  _id: string;
  title: string;
  description?: string;
  photo?: string;
  cover_photo?: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
  __v: number;
}

export interface CampaignStats {
  total_campaigns: number;
  active_campaigns: number;
  inactive_campaigns: number;
  recent_campaigns: number;
}

export interface CampaignFilters {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: "active" | "inactive";
  summary?: boolean;
}

export interface CampaignResponse {
  success: boolean;
  data: {
    campaigns: Campaign[];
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
export interface CampaignPartialResponse {
  campaigns: Campaign[];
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

export interface CampaignStatsResponse {
  success: boolean;
  data: CampaignStats;
  timestamp: string;
}
export interface CampaignByIdResponse {
  success: boolean;
  data: Campaign;
  timestamp: string;
}
export interface Campaign {
  _id: string;
  title: string;
  description?: string;
  photo?: string;
  cover_photo?: string;
  status: "active" | "inactive";
  created_at: string;
  updated_at: string;
  __v: number;
}

export interface CampaignStats {
  total_campaigns: number;
  active_campaigns: number;
  inactive_campaigns: number;
  recent_campaigns: number;
}

export interface CampaignFilters {
  page?: number;
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
  search?: string;
  status?: "active" | "inactive";
  summary?: boolean;
}

export interface CampaignResponse {
  success: boolean;
  data: {
    campaigns: Campaign[];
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

export interface CampaignStatsResponse {
  success: boolean;
  data: CampaignStats;
  timestamp: string;
}
