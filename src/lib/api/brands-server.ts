import { IBrandsResponse } from "@/types/brands-client.types";

export async function getBrandsWithProducts(): Promise<IBrandsResponse> {
  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/brands?include_products=true&limit=50&status=active`
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching brands with products:", error);
    // Return empty response instead of throwing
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
}
