// Client-side API functions for product campaigns

export interface GallerySection {
  _id?: string;
  title: string;
  titles: string[];
  images: string[];
  image_titles: string[];
  button_enabled?: boolean;
  button_text?: string;
  button_position?: "top" | "bottom";
}

export interface ProductCampaignProduct {
  variant_id: string;
  sku: string;
  variant_price: {
    regular: number;
    special?: number;
  };
  stock: number;
  product: {
    _id: string;
    title: string;
    slug: string;
    images: string[];
    category?: {
      _id: string;
      title: string;
      slug: string;
    } | null;
    brand?: {
      _id: string;
      title: string;
    } | null;
    price: {
      regular: number;
      special?: number;
    };
  };
}

export interface ProductCampaign {
  _id: string;
  titles: string[];
  cover_content_type?: "images" | "youtube"; // Added cover content type
  cover_images: string[];
  cover_youtube_urls?: string[]; // Added cover YouTube URLs
  gallery_sections?: GallerySection[]; // New gallery sections structure
  gallery_images: string[]; // Legacy - backward compatibility
  gallery_image_titles: string[]; // Legacy - backward compatibility
  ending_date: string;
  countdown_duration?: string; // Countdown timer duration
  status: string;
  is_show_home_page: boolean;
  views: number;
  clicks: number;
  conversion_count: number;
  created_at: string;
  updated_at: string;
  products: ProductCampaignProduct[];
}

export interface ProductCampaignsResponse {
  campaigns: ProductCampaign[];
  immediate_campaign: ProductCampaign | null;
  product: {
    _id: string;
    title: string;
    slug: string;
  };
  total: number;
  meta: {
    fetched_at: string;
    filter_criteria: {
      status: string;
      not_expired: boolean;
      contains_product_variants: number;
    };
  };
}

/**
 * Get all active campaigns for a specific product
 */
export const getProductCampaigns = async (
  productSlug: string
): Promise<ProductCampaignsResponse> => {
  try {
    const response = await fetch(`/api/products/${productSlug}/campaigns`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      cache: "no-store", // Always fetch fresh campaign data
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch product campaigns: ${response.status}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error(
        data.error?.message || "Failed to fetch product campaigns"
      );
    }

    return data.data;
  } catch (error) {
    console.error("Error fetching product campaigns:", error);
    throw error;
  }
};

/**
 * Track campaign view analytics
 */
export const trackCampaignView = async (campaignId: string): Promise<void> => {
  try {
    await fetch("/api/campaigns/analytics/view", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ campaign_id: campaignId }),
    });
  } catch (error) {
    // Analytics failures should not break the user experience
    console.warn("Failed to track campaign view:", error);
  }
};

/**
 * Track campaign click analytics
 */
export const trackCampaignClick = async (campaignId: string): Promise<void> => {
  try {
    await fetch("/api/campaigns/analytics/click", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ campaign_id: campaignId }),
    });
  } catch (error) {
    // Analytics failures should not break the user experience
    console.warn("Failed to track campaign click:", error);
  }
};

/**
 * Track campaign conversion analytics
 */
export const trackCampaignConversion = async (
  campaignId: string
): Promise<void> => {
  try {
    await fetch("/api/campaigns/analytics/conversion", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ campaign_id: campaignId }),
    });
  } catch (error) {
    // Analytics failures should not break the user experience
    console.warn("Failed to track campaign conversion:", error);
  }
};
