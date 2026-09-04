import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { UpdateSocialLinkInput } from "@/features/admin/content-management/types/social-links.types";
import { connectToDatabase } from "@/database/db";
// Import models to ensure registration
import "@/database/models";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { SocialLinkModel } from "@/features/admin/content-management/schema/social-links.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(
        sendResponse(false, "Social link not found", null),
        { status: 404 }
      );
    }

    await connectToDatabase();

    // Await params in Next.js 15
    const { id } = await params;

    const socialLinkData = await SocialLinkModel.findById(id).lean();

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
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    // Safe mode check - return error if active
    if (await isSafeModeActive()) {
      return NextResponse.json(
        sendResponse(false, "Safe mode is active. Update operations are disabled.", null),
        { status: 403 }
      );
    }

    await connectToDatabase();

    // Await params in Next.js 15
    const { id } = await params;

    // Validate session user
    if (!session.user?.id) {
      return NextResponse.json(
        sendResponse(false, "User session is invalid", null),
        { status: 401 }
      );
    }

    const body: UpdateSocialLinkInput = await request.json();
    const { platform, url, isActive, priority } = body;

    // Check if social link exists
    const existingSocialLink = await SocialLinkModel.findById(id);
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
        _id: { $ne: id },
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
      id,
      updateData,
      { new: true, runValidators: true }
    ).lean();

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
      sendResponse(true, "Social link updated successfully", {
        social_link: socialLink,
      }),
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error updating social link:", error);

    // Handle validation errors
    if (error.name === "ValidationError") {
      const validationErrors = Object.values(error.errors).map(
        (err: any) => err.message
      );
      return NextResponse.json(
        sendResponse(
          false,
          `Validation failed: ${validationErrors.join(", ")}`,
          null
        ),
        { status: 400 }
      );
    }

    // Handle duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      const value = error.keyValue[field];
      return NextResponse.json(
        sendResponse(
          false,
          `A social link with ${field} '${value}' already exists`,
          null
        ),
        { status: 409 }
      );
    }

    // Handle URL validation errors
    if (error.message && error.message.includes("Please enter a valid URL")) {
      return NextResponse.json(
        sendResponse(
          false,
          "Please enter a valid URL format (e.g., https://example.com)",
          null
        ),
        { status: 400 }
      );
    }

    // Handle other specific errors
    if (error.message) {
      return NextResponse.json(
        sendResponse(
          false,
          `Failed to update social link: ${error.message}`,
          null
        ),
        { status: 500 }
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
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    // Safe mode check - return error if active
    if (await isSafeModeActive()) {
      return NextResponse.json(
        sendResponse(false, "Safe mode is active. Delete operations are disabled.", null),
        { status: 403 }
      );
    }

    await connectToDatabase();

    // Await params in Next.js 15
    const { id } = await params;

    const socialLinkData = await SocialLinkModel.findById(id).lean();
    if (!socialLinkData) {
      return NextResponse.json(
        sendResponse(false, "Social link not found", null),
        { status: 404 }
      );
    }

    await SocialLinkModel.findByIdAndDelete(id);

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
