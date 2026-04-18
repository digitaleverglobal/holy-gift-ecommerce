import { cookies } from "next/headers";
import { ITemplateSelection } from "../../types/templateSelection.type";

export const getOrCreateTemplateSelection = async (): Promise<{
  success: boolean;
  data: ITemplateSelection;
}> => {
  try {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL;

    if (!baseUrl) {
      console.warn("NEXT_PUBLIC_API_URL is not set, using default template");
      return {
        success: true,
        data: {
          _id: "default",
          template_number: 1,
        } as ITemplateSelection,
      };
    }

    const cookieStore = await cookies();
    const cookieHeader = cookieStore.toString();

    const response = await fetch(`${baseUrl}/template-selection`, {
      headers: {
        "Content-Type": "application/json",
        Cookie: cookieHeader,
      },
      method: "GET",
      // next: { revalidate: 60 }, // Cache for 60 seconds
      // signal: AbortSignal.timeout(5000), // 5 second timeout
    });

    if (!response.ok) {
      console.error("Failed to fetch template selection, using default");
      return {
        success: true,
        data: {
          _id: "default",
          template_number: 1,
        } as ITemplateSelection,
      };
    }

    return response.json();
  } catch (error) {
    console.error("Error in getOrCreateTemplateSelection:", error);
    // Return default template instead of failing
    return {
      success: true,
      data: {
        _id: "default",
        template_number: 1,
      } as ITemplateSelection,
    };
  }
};
