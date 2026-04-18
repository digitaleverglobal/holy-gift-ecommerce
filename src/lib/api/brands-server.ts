import { IBrandsResponse } from "@/types/brands-client.types";

export async function getBrandsWithProducts(): Promise<IBrandsResponse> {
  try {
    // During build, NEXT_PUBLIC_BASE_URL might not be available or server might not be running
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;

    if (!baseUrl) {
      console.warn("NEXT_PUBLIC_BASE_URL is not set");
      return getEmptyBrandsResponse();
    }

    const response = await fetch(
      `${baseUrl}/api/brands?include_products=true&limit=50&status=active`,
      {
        next: { revalidate: 60 }, // Cache for 60 seconds
        signal: AbortSignal.timeout(5000), // 5 second timeout
      }
    );

    if (!response.ok) {
      console.error(`HTTP error! status: ${response.status}`);
      return getEmptyBrandsResponse();
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching brands with products:", error);
    return getEmptyBrandsResponse();
  }
}

function getEmptyBrandsResponse(): IBrandsResponse {
  return {
    status: false,
    message: "Failed to fetch brands",
    data: {
      brands: [],
      pagination: {
        current_page: 1,
        total_pages: 0,
        total_items: 0,
        has_next_page: false,
        has_previous_page: false,
        limit: 50,
      },
    },
  };
}
