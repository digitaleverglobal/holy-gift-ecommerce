import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { CreateSocialLinkInput } from "@/features/admin/content-management/types/social-links.types";
import { connectToDatabase } from "@/database/db";
// Import models to ensure registration
import "@/database/models";
import { SocialLinkModel } from "@/features/admin/content-management/schema/social-links.schema";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const platform = searchParams.get("platform");
    const isActive = searchParams.get("isActive");

    // Build query
    const query: any = {};
    if (platform) query.platform = platform;
    if (isActive !== null && isActive !== undefined) {
      query.isActive = isActive === "true";
    }

    const skip = (page - 1) * limit;

    const [socialLinksData, total] = await Promise.all([
      SocialLinkModel.find(query)
        .populate("createdBy", "name email")
        .populate("updatedBy", "name email")
        .sort({ priority: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(), // Use lean() to get plain objects
      SocialLinkModel.countDocuments(query),
    ]);

    // Convert to plain objects to avoid serialization issues
    const socialLinks = socialLinksData.map((link: any) => ({
      id: link._id?.toString() || link.id,
      platform: link.platform,
      url: link.url,
      isActive: link.isActive,
      priority: link.priority,
      createdBy: link.createdBy?._id?.toString() || link.createdBy,
      updatedBy: link.updatedBy?._id?.toString() || link.updatedBy,
      createdAt: link.createdAt?.toISOString
        ? link.createdAt.toISOString()
        : link.createdAt,
      updatedAt: link.updatedAt?.toISOString
        ? link.updatedAt.toISOString()
        : link.updatedAt,
    }));

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json(
      sendResponse(true, "Social links retrieved successfully", {
        social_links: socialLinks,
        total,
        page,
        limit,
        totalPages,
      }),
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching social links:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to fetch social links", null),
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    await connectToDatabase();

    const body: CreateSocialLinkInput = await request.json();
    const { platform, url, isActive = true, priority = 0 } = body;

    // Validate required fields
    if (!platform || !url) {
      return NextResponse.json(
        sendResponse(false, "Platform and URL are required", null),
        { status: 400 }
      );
    }

    // Check if platform already exists and is active
    const existingSocialLink = await SocialLinkModel.findOne({
      platform,
      isActive: true,
    });

    if (existingSocialLink) {
      return NextResponse.json(
        sendResponse(
          false,
          `Active social link for ${platform} already exists`,
          null
        ),
        { status: 409 }
      );
    }

    const socialLink = new SocialLinkModel({
      platform,
      url,
      isActive,
      priority,
      createdBy: session.user.id,
    });

    await socialLink.save();

    // Convert to plain object to avoid serialization issues
    const socialLinkPlain = {
      id: socialLink._id.toString(),
      platform: socialLink.platform,
      url: socialLink.url,
      isActive: socialLink.isActive,
      priority: socialLink.priority,
      createdBy: socialLink.createdBy?.toString(),
      updatedBy: socialLink.updatedBy?.toString(),
      createdAt: socialLink.createdAt?.toISOString(),
      updatedAt: socialLink.updatedAt?.toISOString(),
    };

    return NextResponse.json(
      sendResponse(true, "Social link created successfully", {
        social_link: socialLinkPlain,
      }),
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error creating social link:", error);

    if (error.code === 11000) {
      return NextResponse.json(
        sendResponse(
          false,
          "Social link for this platform already exists",
          null
        ),
        { status: 409 }
      );
    }

    return NextResponse.json(
      sendResponse(false, "Failed to create social link", null),
      { status: 500 }
    );
  }
}
