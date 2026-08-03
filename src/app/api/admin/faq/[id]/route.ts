import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { FAQModel } from "@/features/admin/faq/schema/faq.schema";
import { z } from "zod";
import mongoose from "mongoose";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors/custom-errors";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Validation schema
const faqUpdateSchema = z.object({
  question: z
    .string()
    .min(5, "Question must be at least 5 characters")
    .optional(),
  answer: z
    .string()
    .min(10, "Answer must be at least 10 characters")
    .optional(),
  category: z.string().min(2, "Category is required").optional(),
  status: z.enum(["active", "inactive"]).optional(),
  order: z.number().optional(),
});

/**
 * GET /api/admin/faq/[id]
 * Get single FAQ by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ValidationError("Invalid FAQ ID");
    }

    const faq = await FAQModel.findById(id).lean();

    if (!faq) {
      throw new NotFoundError("FAQ not found");
    }

    return createSuccessResponse({ faq });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/admin/faq/[id]
 * Update FAQ by ID
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ValidationError("Invalid FAQ ID");
    }

    const body = await request.json();

    // Validate request body
    const validatedData = faqUpdateSchema.parse(body);

    // Update FAQ
    const faq = await FAQModel.findByIdAndUpdate(
      id,
      { $set: validatedData },
      { new: true, runValidators: true }
    );

    if (!faq) {
      throw new NotFoundError("FAQ not found");
    }

    return createSuccessResponse({ faq }, 200, "FAQ updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/admin/faq/[id]
 * Delete FAQ by ID
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ValidationError("Invalid FAQ ID");
    }

    const faq = await FAQModel.findByIdAndDelete(id);

    if (!faq) {
      throw new NotFoundError("FAQ not found");
    }

    return createSuccessResponse(null, 200, "FAQ deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
