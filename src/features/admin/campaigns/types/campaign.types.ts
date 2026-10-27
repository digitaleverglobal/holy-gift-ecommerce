import mongoose, { Document } from "mongoose";

export interface GallerySection {
  title: string;
  titles: string[];
  images: string[];
  image_titles: string[];
  button_enabled?: boolean;
  button_text?: string;
  button_position?: "top" | "bottom";
}

export interface ICampaignGiftProduct {
  /** The product handed out as the gift/bonus. */
  product_id: mongoose.Types.ObjectId;
  /** Variants the customer can choose from at checkout (e.g. M / XL / XXL). */
  variant_ids: mongoose.Types.ObjectId[];
  /** The (usually heavily reduced) price the customer pays for it. */
  price: number;
  /** Buy X get Y — X campaign-product units unlock the gift. */
  required_quantity?: number;
  /** …Y gift units per multiple of X. */
  gift_quantity?: number;
}

export interface ICampaign extends Document {
  _id: mongoose.Types.ObjectId;
  titles: string[];
  slug: string;
  cover_content_type?: "images" | "youtube";
  cover_images: string[];
  cover_youtube_urls: string[];
  gallery_sections: GallerySection[];
  // Backward compatibility - deprecated
  gallery_images: string[];
  gallery_image_titles: string[];
  regular_price: number;
  offer_price?: number;
  is_show_home_page: boolean;
  ending_date: Date;
  countdown_duration?: string; // Duration format: "2d 3h" or "12h"
  product_variants: mongoose.Types.ObjectId[];
  /** Optional gift/bonus product, included with any product bought from the campaign. */
  gift_product?: ICampaignGiftProduct;
  status: "active" | "inactive" | "expired";
  views: number;
  clicks: number;
  conversion_count: number;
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
  titles: string[];
  slug: string;
  cover_content_type: "images" | "youtube";
  cover_images: string[];
  cover_youtube_urls: string[];
  gallery_sections: GallerySection[];
  // Backward compatibility - deprecated
  gallery_images: string[];
  gallery_image_titles: string[];
  regular_price: number;
  offer_price?: number;
  is_show_home_page: boolean;
  ending_date: string;
  countdown_duration?: string; // Duration format: "2d 3h" or "12h"
  product_variants: string[];
  status: "active" | "inactive" | "expired";
  views: number;
  clicks: number;
  conversion_count: number;
  created_at: string;
  updated_at: string;
  __v: number;
}

// Extended campaign interface for when product_variants are populated
export interface PopulatedCampaign extends Omit<Campaign, "product_variants"> {
  product_variants: Array<{
    _id: string;
    product_id: {
      _id: string;
      title: string;
      category_id: string;
      images: string[];
    };
    SKU: string;
    regular_price: number;
    special_price?: number;
    stock: number;
  }>;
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
  status?: "active" | "inactive" | "expired";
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
