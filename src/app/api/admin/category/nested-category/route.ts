import { connectToDatabase } from "@/database/db";
import CategoryModel from "@/features/admin/categories/schema/categorySchema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { NextRequest } from "next/server";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user
    // const user = await authenticateRequest(request);
    // requireRole(user, "superadmin", "admin");
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse({ categories: [] });
    }

    // Connect to database
    await connectToDatabase();

    // Fetch all categories
    const allCategories = await CategoryModel.find({})
      .sort({ createdAt: -1 })
      .lean();

    // Convert flat list to a map
    const categoryMap = new Map<string, any>();

    allCategories.forEach((cat) => {
      cat.children = [];
      categoryMap.set(String(cat._id), cat);
    });

    const rootCategories: any[] = [];

    allCategories.forEach((cat) => {
      const parentId = cat.parent_category?.toString();
      if (parentId && categoryMap.has(parentId)) {
        categoryMap.get(parentId).children.push(cat);
      } else {
        rootCategories.push(cat);
      }
    });

    return createSuccessResponse({ categories: rootCategories });
  } catch (error) {
    return handleApiError(error);
  }
}
