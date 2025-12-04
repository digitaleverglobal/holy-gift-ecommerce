import { cookies } from "next/headers";
import { ProductCampaignsResponse } from "./product-campaigns";

export const getProductCampaignServer = async (
  productSlug: string
): Promise<ProductCampaignsResponse> => {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    // Add timestamp to prevent caching issues
    const timestamp = new Date().getTime();
    const url = `${process.env.NEXT_PUBLIC_BASE_URL}/api/products/${productSlug}/campaigns?t=${timestamp}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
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
