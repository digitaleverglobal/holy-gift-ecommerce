import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateProductSchema } from "@/features/admin/products/validation/product.validation";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import mongoose from "mongoose";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid product ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find product by ID with populated references
    const product = await ProductModel.findById(id)
      .populate("category_id", "title")
      .populate("brand", "title")
      .lean();

    if (!product) {
      throw new NotFoundError("Product not found");
    }

    return createSuccessResponse(product);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid product ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(request, updateProductSchema);

    // Connect to database
    await connectToDatabase();

    // Check if SKU is being updated and already exists
    if (updateData.SKU) {
      const existingProduct = await ProductModel.findOne({
        SKU: updateData.SKU,
        _id: { $ne: id },
      });

      if (existingProduct) {
        throw new BadRequestError("SKU already exists");
      }
    }

    // Check if slug is being updated and already exists
    if (updateData.slug) {
      const existingSlug = await ProductModel.findOne({
        slug: updateData.slug,
        _id: { $ne: id },
      });

      if (existingSlug) {
        throw new BadRequestError("Slug already exists");
      }
    }

    // Update product
    const product = await ProductModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate([
      { path: "category_id", select: "title" },
      { path: "brand", select: "title" },
    ]);

    if (!product) {
      throw new NotFoundError("Product not found");
    }

    return createSuccessResponse(product.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid product ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete product
    const product = await ProductModel.findByIdAndDelete(id);

    if (!product) {
      throw new NotFoundError("Product not found");
    }

    return createSuccessResponse({ message: "Product deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
