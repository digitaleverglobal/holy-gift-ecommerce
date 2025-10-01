import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { UpdateSocialLinkInput } from "@/features/admin/content-management/types/social-links.types";
import { connectToDatabase } from "@/database/db";
// Import models to ensure registration
import "@/database/models";
import { SocialLinkModel } from "@/features/admin/content-management/schema/social-links.schema";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    await connectToDatabase();

    const socialLinkData = await SocialLinkModel.findById(params.id)
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .lean();

    if (!socialLinkData) {
      return NextResponse.json(
        sendResponse(false, "Social link not found", null),
        { status: 404 }
      );
    }

    // Convert to plain object to avoid serialization issues
    const socialLink = {
      id: (socialLinkData as any)._id?.toString(),
      platform: (socialLinkData as any).platform,
      url: (socialLinkData as any).url,
      isActive: (socialLinkData as any).isActive,
      priority: (socialLinkData as any).priority,
      createdBy:
        (socialLinkData as any).createdBy?._id?.toString() ||
        (socialLinkData as any).createdBy,
      updatedBy:
        (socialLinkData as any).updatedBy?._id?.toString() ||
        (socialLinkData as any).updatedBy,
      createdAt: (socialLinkData as any).createdAt?.toISOString
        ? (socialLinkData as any).createdAt.toISOString()
        : (socialLinkData as any).createdAt,
      updatedAt: (socialLinkData as any).updatedAt?.toISOString
        ? (socialLinkData as any).updatedAt.toISOString()
        : (socialLinkData as any).updatedAt,
    };

    return NextResponse.json(
      sendResponse(true, "Social link retrieved successfully", {
        social_link: socialLink,
      }),
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching social link:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to fetch social link", null),
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    await connectToDatabase();

    const body: UpdateSocialLinkInput = await request.json();
    const { platform, url, isActive, priority } = body;

    // Check if social link exists
    const existingSocialLink = await SocialLinkModel.findById(params.id);
    if (!existingSocialLink) {
      return NextResponse.json(
        sendResponse(false, "Social link not found", null),
        { status: 404 }
      );
    }

    // If platform is being changed, check for conflicts
    if (platform && platform !== existingSocialLink.platform) {
      const conflictingSocialLink = await SocialLinkModel.findOne({
        platform,
        isActive: true,
        _id: { $ne: params.id },
      });

      if (conflictingSocialLink) {
        return NextResponse.json(
          sendResponse(
            false,
            `Active social link for ${platform} already exists`,
            null
          ),
          { status: 409 }
        );
      }
    }

    const updateData: any = {
      updatedBy: session.user.id,
    };

    if (platform !== undefined) updateData.platform = platform;
    if (url !== undefined) updateData.url = url;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (priority !== undefined) updateData.priority = priority;

    const socialLinkData = await SocialLinkModel.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    )
      .populate("createdBy", "name email")
      .populate("updatedBy", "name email")
      .lean();

    // Convert to plain object to avoid serialization issues
    const socialLink = {
      id: (socialLinkData as any)._id?.toString(),
      platform: (socialLinkData as any).platform,
      url: (socialLinkData as any).url,
      isActive: (socialLinkData as any).isActive,
      priority: (socialLinkData as any).priority,
      createdBy:
        (socialLinkData as any).createdBy?._id?.toString() ||
        (socialLinkData as any).createdBy,
      updatedBy:
        (socialLinkData as any).updatedBy?._id?.toString() ||
        (socialLinkData as any).updatedBy,
      createdAt: (socialLinkData as any).createdAt?.toISOString
        ? (socialLinkData as any).createdAt.toISOString()
        : (socialLinkData as any).createdAt,
      updatedAt: (socialLinkData as any).updatedAt?.toISOString
        ? (socialLinkData as any).updatedAt.toISOString()
        : (socialLinkData as any).updatedAt,
    };

    return NextResponse.json(
      sendResponse(true, "Social link updated successfully", {
        social_link: socialLink,
      }),
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error updating social link:", error);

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
      sendResponse(false, "Failed to update social link", null),
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    await connectToDatabase();

    const socialLinkData = await SocialLinkModel.findById(params.id).lean();
    if (!socialLinkData) {
      return NextResponse.json(
        sendResponse(false, "Social link not found", null),
        { status: 404 }
      );
    }

    await SocialLinkModel.findByIdAndDelete(params.id);

    // Convert to plain object to avoid serialization issues
    const socialLink = {
      id: (socialLinkData as any)._id?.toString(),
      platform: (socialLinkData as any).platform,
      url: (socialLinkData as any).url,
      isActive: (socialLinkData as any).isActive,
      priority: (socialLinkData as any).priority,
      createdBy: (socialLinkData as any).createdBy?.toString(),
      updatedBy: (socialLinkData as any).updatedBy?.toString(),
      createdAt: (socialLinkData as any).createdAt?.toISOString
        ? (socialLinkData as any).createdAt.toISOString()
        : (socialLinkData as any).createdAt,
      updatedAt: (socialLinkData as any).updatedAt?.toISOString
        ? (socialLinkData as any).updatedAt.toISOString()
        : (socialLinkData as any).updatedAt,
    };

    return NextResponse.json(
      sendResponse(true, "Social link deleted successfully", {
        social_link: socialLink,
      }),
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error deleting social link:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to delete social link", null),
      { status: 500 }
    );
  }
}
