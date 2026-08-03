import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { FAQModel } from "@/features/admin/faq/schema/faq.schema";
import { z } from "zod";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Validation schema
const faqSchema = z.object({
  question: z.string().min(5, "Question must be at least 5 characters"),
  answer: z.string().min(10, "Answer must be at least 10 characters"),
  category: z.string().min(2, "Category is required"),
  status: z.enum(["active", "inactive"]).optional().default("active"),
  order: z.number().optional().default(0),
});

/**
 * GET /api/admin/faq
 * Get all FAQs (admin)
 * Query params:
 * - status: Filter by status (optional)
 * - category: Filter by category (optional)
 * - page: Page number (default: 1)
 * - limit: Items per page (default: 20)
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    // Build query
    const query: any = {};
    if (status) query.status = status;
    if (category) query.category = category;

    // Fetch FAQs with pagination
    const [faqs, total] = await Promise.all([
      FAQModel.find(query)
        .sort({ order: 1, created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      FAQModel.countDocuments(query),
    ]);

    // Get all categories
    const categories = await FAQModel.distinct("category");

    return createSuccessResponse({
      faqs,
      categories: categories.sort(),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/admin/faq
 * Create a new FAQ
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();

    const body = await request.json();

    // Validate request body
    const validatedData = faqSchema.parse(body);

    // Create FAQ
    const faq = await FAQModel.create(validatedData);

    return createSuccessResponse({ faq }, 201, "FAQ created successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
