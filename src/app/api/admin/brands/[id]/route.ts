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
import { updateBrandSchema } from "@/features/admin/brands/validation/brand.validation";
import { BrandModel } from "@/features/admin/brands/schema/brand.schema";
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
      throw new BadRequestError("Invalid brand ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find brand by ID
    const brand = await BrandModel.findById(id).lean();

    if (!brand) {
      throw new NotFoundError("Brand not found");
    }

    return createSuccessResponse(brand);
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
      throw new BadRequestError("Invalid brand ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(request, updateBrandSchema);

    // Connect to database
    await connectToDatabase();

    // Check if title is being updated and already exists
    if (updateData.title) {
      const existingBrand = await BrandModel.findOne({
        title: { $regex: new RegExp(`^${updateData.title}$`, "i") },
        _id: { $ne: id },
      });

      if (existingBrand) {
        throw new BadRequestError("Brand title already exists");
      }
    }

    // Check if slug is being updated and already exists
    if (updateData.slug) {
      const existingSlug = await BrandModel.findOne({
        slug: updateData.slug,
        _id: { $ne: id },
      });

      if (existingSlug) {
        throw new BadRequestError(
          "Brand slug already exists. Please use a different slug."
        );
      }
    }

    // Update brand
    const brand = await BrandModel.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!brand) {
      throw new NotFoundError("Brand not found");
    }

    return createSuccessResponse(brand.toJSON());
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
      throw new BadRequestError("Invalid brand ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Check if brand exists
    const brand = await BrandModel.findById(id);
    if (!brand) {
      throw new NotFoundError("Brand not found");
    }

    // Check if brand has any products
    const { ProductModel } = await import(
      "@/features/admin/products/schema/product.schema"
    );
    const productCount = await ProductModel.countDocuments({ brand: id });

    if (productCount > 0) {
      throw new BadRequestError(
        `Cannot delete brand. It has ${productCount} product${
          productCount > 1 ? "s" : ""
        } associated with it. Please remove or reassign the products first.`
      );
    }

    // Delete brand
    await BrandModel.findByIdAndDelete(id);

    return createSuccessResponse({ message: "Brand deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
