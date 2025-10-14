import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { FAQModel } from "@/features/admin/faq/schema/faq.schema";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";

/**
 * GET /api/faq
 * Public endpoint to fetch all active FAQs
 * Query params:
 * - category: Filter by category (optional)
 */
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get("category");

    // Build query
    const query: any = { status: "active" };
    if (category) {
      query.category = category;
    }

    // Fetch FAQs sorted by order and creation date
    const faqs = await FAQModel.find(query)
      .select("question answer category order created_at updated_at")
      .sort({ order: 1, created_at: -1 })
      .lean();

    // Get unique categories
    const categories = await FAQModel.distinct("category", {
      status: "active",
    });

    return createSuccessResponse({
      faqs,
      categories: categories.sort(),
      total: faqs.length,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
