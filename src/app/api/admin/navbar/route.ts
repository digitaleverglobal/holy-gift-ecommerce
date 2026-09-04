import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { sendResponse } from "@/utils/sendResponse";
import { createNavbarItemSchema } from "@/features/admin/content-management/validation/navbar.validation";
import { connectToDatabase } from "@/database/db";
// Import models to ensure registration
import "@/database/models";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { NavbarItemModel } from "@/features/admin/content-management/schema/navbar.schema";
import { revalidatePath } from "next/cache";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const title = searchParams.get("title");
    const is_active = searchParams.get("is_active");

    // Build query
    const query: any = {};
    if (title) {
      query.title = { $regex: title, $options: "i" }; // Case-insensitive search
    }
    if (is_active !== null && is_active !== undefined) {
      query.is_active = is_active === "true";
    }

    const skip = (page - 1) * limit;

    const [navbarItemsData, total] = await Promise.all([
      NavbarItemModel.find(query)
        .sort({ priority: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(), // Use lean() to get plain objects
      NavbarItemModel.countDocuments(query),
    ]);

    // Convert to plain objects to avoid serialization issues
    const navbarItems = navbarItemsData.map((item: any) => ({
      id: item._id?.toString() || item.id,
      title: item.title,
      slug: item.slug,
      is_active: item.is_active,
      priority: item.priority,
      createdBy: item.createdBy?.toString(),
      updatedBy: item.updatedBy?.toString(),
      createdAt: item.createdAt?.toISOString(),
      updatedAt: item.updatedAt?.toISOString(),
    }));

    const responseData = {
      navbar_items: navbarItems,
      pagination: {
        current_page: page,
        total_pages: Math.ceil(total / limit),
        total_items: total,
        items_per_page: limit,
      },
    };

    return NextResponse.json(
      sendResponse(true, "Navbar items fetched successfully", responseData),
      { status: 200 }
    );
  } catch (error) {
    console.error("Get navbar items error:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to fetch navbar items", null),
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json(sendResponse(true, "Safe mode is active", []), {
        status: 200,
      });
    }

    const body = await request.json();

    // Validate request body using Zod schema
    const validationResult = createNavbarItemSchema.safeParse(body);

    if (!validationResult.success) {
      const errorMessage = validationResult.error.issues
        .map((err) => err.message)
        .join(", ");
      return NextResponse.json(sendResponse(false, errorMessage, null), {
        status: 400,
      });
    }

    const { title, slug, is_active, priority } = validationResult.data;

    // Check if slug already exists
    const existingNavbarItem = await NavbarItemModel.findOne({ slug });
    if (existingNavbarItem) {
      return NextResponse.json(
        sendResponse(false, "Slug already exists", null),
        { status: 400 }
      );
    }

    // Find admin by email
    const admin = await AdminModel.findOne({ email: session.user.email });
    if (!admin) {
      return NextResponse.json(sendResponse(false, "Admin not found", null), {
        status: 404,
      });
    }

    const newNavbarItem = new NavbarItemModel({
      title,
      slug,
      is_active,
      priority,
      createdBy: admin._id,
    });

    await newNavbarItem.save();

    // Convert to plain object
    const savedNavbarItem = {
      id: newNavbarItem._id.toString(),
      title: newNavbarItem.title,
      slug: newNavbarItem.slug,
      is_active: newNavbarItem.is_active,
      priority: newNavbarItem.priority,
      createdBy: newNavbarItem.createdBy.toString(),
      createdAt: newNavbarItem.createdAt.toISOString(),
      updatedAt: newNavbarItem.updatedAt.toISOString(),
    };

    // Revalidate the navbar page to refresh data
    revalidatePath("/admin/content-management/navbar");

    return NextResponse.json(
      sendResponse(true, "Navbar item created successfully", {
        navbar_item: savedNavbarItem,
      }),
      { status: 201 }
    );
  } catch (error) {
    console.error("Create navbar item error:", error);

    // Handle duplicate key error
    if (error instanceof Error && error.message.includes("duplicate key")) {
      return NextResponse.json(
        sendResponse(false, "Slug already exists", null),
        { status: 400 }
      );
    }

    return NextResponse.json(
      sendResponse(false, "Failed to create navbar item", null),
      { status: 500 }
    );
  }
}
