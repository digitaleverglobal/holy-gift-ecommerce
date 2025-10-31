import { cookies } from "next/headers";
import { NavbarResponse, SiteConfigResponse } from "../../types/navbar.types";

export async function getCachedNavbarItems(): Promise<NavbarResponse> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/admin/navbar?limit=100&is_active=true`,
      {
        headers: {
          Cookie: cookieHeader,
        },
        cache: "no-store", // Disable caching to always get fresh data
        next: {
          revalidate: 300, // Revalidate every 5 minutes for better performance
        },
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching navbar items:", error);
    // Return empty response instead of throwing
    return {
      success: false,
      message: "Failed to fetch navbar items",
      data: {
        navbar_items: [],
      },
    };
  }
}

export async function getCachedSiteConfig(): Promise<SiteConfigResponse> {
  try {
    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_BASE_URL}/api/admin/content-management/site-config`,
      {
        headers: {
          Cookie: cookieHeader,
        },
        cache: "no-store", // Disable caching to always get fresh data
      }
    );

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error("Error fetching site config:", error);
    // Return empty response instead of throwing
    return {
      status: false,
      message: "Failed to fetch site config",
      data: {
        site_config: {},
      },
    };
  }
}
