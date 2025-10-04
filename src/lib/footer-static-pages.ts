import { IStaticPage } from "@/features/admin/static-page/types/static-page.types";

// Client-side service to fetch active static pages for footer
export async function getActiveStaticPagesForFooter(): Promise<IStaticPage[]> {
  try {
    const response = await fetch(
      `/api/admin/static-pages?limit=10&status=active`
    );

    if (!response.ok) {
      console.error("Failed to fetch static pages for footer");
      return [];
    }

    const data = await response.json();
    return data.data?.static_pages || [];
  } catch (error) {
    console.error("Error fetching static pages for footer:", error);
    return [];
  }
}
