import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import {
  updateNavbarItemSchema,
  navbarItemParamsSchema,
} from "@/features/admin/content-management/validation/navbar.validation";
import { connectToDatabase } from "@/database/db";
// Import models to ensure registration
import "@/database/models";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { NavbarItemModel } from "@/features/admin/content-management/schema/navbar.schema";
import { revalidatePath } from "next/cache";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // const session = await getServerAuthSession();
    // if (!session?.user) {
    //   return NextResponse.json(sendResponse(false, "Unauthorized", null), {
    //     status: 401,
    //   });
    // }

    await connectToDatabase();

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(sendResponse(true, "Safe mode is active", []), {
        status: 200,
      });
    }

    const { id } = await params;

    // Validate params
    const paramsValidation = navbarItemParamsSchema.safeParse({ id });
    if (!paramsValidation.success) {
      return NextResponse.json(sendResponse(false, "Invalid ID format", null), {
        status: 400,
      });
    }

    const navbarItem = await NavbarItemModel.findById(id).lean();

    if (!navbarItem) {
      return NextResponse.json(
        sendResponse(false, "Navbar item not found", null),
        { status: 404 }
      );
    }

    // Convert to plain object with proper typing
    const responseNavbarItem = {
      id: (navbarItem as any)._id.toString(),
      title: (navbarItem as any).title,
      slug: (navbarItem as any).slug,
      is_active: (navbarItem as any).is_active,
      priority: (navbarItem as any).priority,
      createdBy: (navbarItem as any).createdBy?.toString(),
      updatedBy: (navbarItem as any).updatedBy?.toString(),
      createdAt: (navbarItem as any).createdAt?.toISOString(),
      updatedAt: (navbarItem as any).updatedAt?.toISOString(),
    };

    return NextResponse.json(
      sendResponse(true, "Navbar item fetched successfully", {
        navbar_item: responseNavbarItem,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error("Get navbar item error:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to fetch navbar item", null),
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    await connectToDatabase();

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(sendResponse(true, "Safe mode is active", []), {
        status: 200,
      });
    }

    const { id } = await params;

    // Validate params
    const paramsValidation = navbarItemParamsSchema.safeParse({ id });
    if (!paramsValidation.success) {
      return NextResponse.json(sendResponse(false, "Invalid ID format", null), {
        status: 400,
      });
    }

    const body = await request.json();

    // Validate request body using Zod schema
    const validationResult = updateNavbarItemSchema.safeParse(body);

    if (!validationResult.success) {
      const errorMessage = validationResult.error.issues
        .map((err) => err.message)
        .join(", ");
      return NextResponse.json(sendResponse(false, errorMessage, null), {
        status: 400,
      });
    }

    // Find admin by email
    const admin = await AdminModel.findOne({ email: session.user.email });
    if (!admin) {
      return NextResponse.json(sendResponse(false, "Admin not found", null), {
        status: 404,
      });
    }

    // Check if slug already exists (excluding current item)
    if (validationResult.data.slug) {
      const existingNavbarItem = await NavbarItemModel.findOne({
        slug: validationResult.data.slug,
        _id: { $ne: id },
      });
      if (existingNavbarItem) {
        return NextResponse.json(
          sendResponse(false, "Slug already exists", null),
          { status: 400 }
        );
      }
    }

    const updatedNavbarItem = await NavbarItemModel.findByIdAndUpdate(
      id,
      {
        ...validationResult.data,
        updatedBy: admin._id,
      },
      { new: true, runValidators: true }
    ).lean();

    if (!updatedNavbarItem) {
      return NextResponse.json(
        sendResponse(false, "Navbar item not found", null),
        { status: 404 }
      );
    }

    // Convert to plain object with proper typing
    const responseNavbarItem = {
      id: (updatedNavbarItem as any)._id.toString(),
      title: (updatedNavbarItem as any).title,
      slug: (updatedNavbarItem as any).slug,
      is_active: (updatedNavbarItem as any).is_active,
      priority: (updatedNavbarItem as any).priority,
      createdBy: (updatedNavbarItem as any).createdBy?.toString(),
      updatedBy: (updatedNavbarItem as any).updatedBy?.toString(),
      createdAt: (updatedNavbarItem as any).createdAt?.toISOString(),
      updatedAt: (updatedNavbarItem as any).updatedAt?.toISOString(),
    };

    // Revalidate the navbar page to refresh data
    revalidatePath("/admin/content-management/navbar");

    return NextResponse.json(
      sendResponse(true, "Navbar item updated successfully", {
        navbar_item: responseNavbarItem,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error("Update navbar item error:", error);

    // Handle duplicate key error
    if (error instanceof Error && error.message.includes("duplicate key")) {
      return NextResponse.json(
        sendResponse(false, "Slug already exists", null),
        { status: 400 }
      );
    }

    return NextResponse.json(
      sendResponse(false, "Failed to update navbar item", null),
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) {
      return NextResponse.json(sendResponse(false, "Unauthorized", null), {
        status: 401,
      });
    }

    await connectToDatabase();

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(sendResponse(true, "Safe mode is active", []), {
        status: 200,
      });
    }

    const { id } = await params;

    // Validate params
    const paramsValidation = navbarItemParamsSchema.safeParse({ id });
    if (!paramsValidation.success) {
      return NextResponse.json(sendResponse(false, "Invalid ID format", null), {
        status: 400,
      });
    }

    const deletedNavbarItem = await NavbarItemModel.findByIdAndDelete(id);

    if (!deletedNavbarItem) {
      return NextResponse.json(
        sendResponse(false, "Navbar item not found", null),
        { status: 404 }
      );
    }

    // Revalidate the navbar page to refresh data
    revalidatePath("/admin/content-management/navbar");

    return NextResponse.json(
      sendResponse(true, "Navbar item deleted successfully", null),
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete navbar item error:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to delete navbar item", null),
      { status: 500 }
    );
  }
}
