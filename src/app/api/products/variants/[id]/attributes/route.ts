import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { ensureModelsRegistered } from "@/database/models";
import mongoose from "mongoose";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid variant ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { VariantAttributeModel } = ensureModelsRegistered();

    // Get URL search params for pagination
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "50");

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Find attributes for the variant
    const [attributes, totalAttributes] = await Promise.all([
      VariantAttributeModel.find({ variant_id: id })
        .populate({
          path: "attribute_id",
          select: "name",
        })
        .populate({
          path: "attribute_item_id",
          select: "item_name",
        })
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      VariantAttributeModel.countDocuments({ variant_id: id }),
    ]);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalAttributes / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return createSuccessResponse({
      attributes,
      pagination: {
        page,
        limit,
        total: totalAttributes,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
