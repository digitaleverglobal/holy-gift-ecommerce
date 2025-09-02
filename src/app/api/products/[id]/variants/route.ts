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
      throw new BadRequestError("Invalid product ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Ensure all models are registered
    const { ProductModel, ProductVariantModel } = ensureModelsRegistered();

    // Check if product exists and is active
    const product = await ProductModel.findOne({
      _id: id,
      status: "active",
    }).lean();

    if (!product) {
      throw new NotFoundError("Product not found");
    }

    // Get URL search params for pagination
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get("page") || "1");
    const limit = parseInt(url.searchParams.get("limit") || "50");

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Find variants for the product
    const [variants, totalVariants] = await Promise.all([
      ProductVariantModel.find({ product_id: id })
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductVariantModel.countDocuments({ product_id: id }),
    ]);

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalVariants / limit);
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    return createSuccessResponse({
      variants,
      pagination: {
        page,
        limit,
        total: totalVariants,
        totalPages,
        hasNextPage,
        hasPrevPage,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
