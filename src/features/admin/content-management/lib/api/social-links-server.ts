import { SocialLinksResponse } from "../../types/social-links.types";
import { connectToDatabase } from "@/database/db";
// Import models to ensure registration
import "@/database/models";
import { SocialLinkModel } from "../../schema/social-links.schema";

export async function getSocialLinks(): Promise<SocialLinksResponse> {
  try {
    await connectToDatabase();

    // Query active social links directly from database
    const socialLinksData = await SocialLinkModel.find({ isActive: true })
      .sort({ priority: 1, createdAt: -1 })
      .limit(100)
      .lean(); // Use lean() for better performance

    // Convert Mongoose documents to plain objects to avoid serialization issues
    const socialLinks = socialLinksData.map((link: any) => ({
      id: link._id?.toString() || link.id,
      platform: link.platform,
      url: link.url,
      isActive: link.isActive,
      priority: link.priority,
      createdBy: link.createdBy?.toString(),
      updatedBy: link.updatedBy?.toString(),
      createdAt: link.createdAt?.toISOString(),
      updatedAt: link.updatedAt?.toISOString(),
    }));

    return {
      success: true,
      data: {
        social_links: socialLinks,
        total: socialLinks.length,
        page: 1,
        limit: 100,
        totalPages: 1,
      },
      message: "Social links retrieved successfully",
    };
  } catch (error) {
    console.error("Error fetching social links:", error);
    // Return empty response on error
    return {
      success: false,
      data: {
        social_links: [],
        total: 0,
        page: 1,
        limit: 100,
        totalPages: 0,
      },
      message: "Failed to fetch social links",
    };
  }
}
