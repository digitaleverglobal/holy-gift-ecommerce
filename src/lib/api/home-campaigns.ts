// API function to fetch home page campaigns
export interface HomeCampaignProduct {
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
    category: string;
    description: string;
    price: {
      regular: number;
      special?: number;
    };
  };
}

export interface HomeCampaign {
  _id: string;
  titles: string[]; // Changed from single title to array of titles
  cover_images: string[]; // Added cover images
  gallery_images: string[]; // Added gallery images
  gallery_image_titles: string[]; // Added gallery image titles
  ending_date: string;
  status: string;
  views: number;
  clicks: number;
  conversion_count: number;
  created_at: string;
  updated_at: string;
  products: HomeCampaignProduct[];
  // Computed field for backward compatibility
  title?: string;
  description?: string;
  images?: string[];
}

export interface HomeCampaignsResponse {
  campaigns: HomeCampaign[];
  total: number;
  meta: {
    fetched_at: string;
    filter_criteria: {
      status: string;
      is_show_home_page: boolean;
      not_expired: boolean;
    };
  };
}

export const getHomeCampaigns = async (params?: {
  limit?: number;
  sort?: string;
  order?: "asc" | "desc";
}): Promise<HomeCampaignsResponse> => {
  const queryString = params
    ? "?" +
      Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== null && v !== "")
        .map(
          ([k, v]) =>
            `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`
        )
        .join("&")
    : "";

  const response = await fetch(`/api/campaigns/home${queryString}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    cache: "no-store", // Always fetch fresh data for home page
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch home campaigns: ${response.status}`);
  }

  const data = await response.json();
  return data.data; // Extract the data from the success response wrapper
};

// Function to track campaign view (for analytics)
export const trackCampaignView = async (campaignId: string): Promise<void> => {
  try {
    await fetch(`/api/campaigns/${campaignId}/track`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action: "view" }),
    });
  } catch (error) {
    console.error("Failed to track campaign view:", error);
    // Don't throw error as this shouldn't break the user experience
  }
};

// Function to track campaign click (for analytics)
export const trackCampaignClick = async (campaignId: string): Promise<void> => {
  try {
    await fetch(`/api/campaigns/${campaignId}/track`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ action: "click" }),
    });
  } catch (error) {
    console.error("Failed to track campaign click:", error);
    // Don't throw error as this shouldn't break the user experience
  }
};
