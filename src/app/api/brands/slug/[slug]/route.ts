import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import mongoose from "mongoose";
import { BrandModel } from "@/features/admin/brands/schema/brand.schema";

interface RouteParams {
  params: { slug: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Await params and extract slug
    const { slug } = await params;

    if (!slug) {
      throw new BadRequestError("Brand slug is required");
    }

    // Connect to database
    await connectToDatabase();

    // Find brand by slug
    const brand = await BrandModel.findOne({ slug: slug.toLowerCase() }).lean();

    if (!brand) {
      throw new NotFoundError("Brand not found");
    }

    return createSuccessResponse(brand);
  } catch (error) {
    return handleApiError(error);
  }
}
