import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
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
import { updateHighlightProductSchema } from "@/features/admin/highlight-products/validation";
import { HighlightProductModel } from "@/features/admin/highlight-products/schema/highlightProduct.schema";
import { HighlightProductTypeModel } from "@/features/admin/highlight-products/schema/highlightProductType.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import mongoose from "mongoose";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid highlight product ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find highlight product by ID
    const highlightProduct = await HighlightProductModel.findById(id)
      .populate({
        path: "product_id",
        select: "title slug images regular_price special_price status",
      })
      .populate({
        path: "highlight_type_id",
        select: "title title_color display_order",
      })
      .lean();

    if (!highlightProduct) {
      throw new NotFoundError("Highlight product not found");
    }

    return createSuccessResponse(highlightProduct);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.HIGHLIGHT.VIEW]);
  if (denied) return denied;

  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid highlight product ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateHighlightProductSchema
    );

    // Connect to database
    await connectToDatabase();

    // Get current highlight product
    const currentHighlightProduct = await HighlightProductModel.findById(id);
    if (!currentHighlightProduct) {
      throw new NotFoundError("Highlight product not found");
    }

    // Validate highlight type if provided
    if (updateData.highlight_type_id) {
      const highlightType = await HighlightProductTypeModel.findById(
        updateData.highlight_type_id
      );
      if (!highlightType) {
        throw new BadRequestError("Highlight product type not found");
      }

      // Check max products limit for new highlight type
      if (
        updateData.highlight_type_id !==
        currentHighlightProduct.highlight_type_id.toString()
      ) {
        const currentProductCount = await HighlightProductModel.countDocuments({
          highlight_type_id: updateData.highlight_type_id,
          status: "active",
        });

        if (currentProductCount >= highlightType.max_products) {
          throw new BadRequestError(
            `Maximum ${highlightType.max_products} products allowed for this highlight type`
          );
        }
      }
    }

    // Validate product if provided
    if (updateData.product_id) {
      const product = await ProductModel.findById(updateData.product_id);
      if (!product) {
        throw new BadRequestError("Product not found");
      }

      // Check if product is already in the highlight type (excluding current record)
      const existingHighlightProduct = await HighlightProductModel.findOne({
        _id: { $ne: id },
        highlight_type_id:
          updateData.highlight_type_id ||
          currentHighlightProduct.highlight_type_id,
        product_id: updateData.product_id,
      });

      if (existingHighlightProduct) {
        throw new BadRequestError(
          "Product is already added to this highlight type"
        );
      }
    }

    // Check display order if provided
    if (updateData.display_order !== undefined) {
      const existingOrder = await HighlightProductModel.findOne({
        _id: { $ne: id },
        highlight_type_id:
          updateData.highlight_type_id ||
          currentHighlightProduct.highlight_type_id,
        display_order: updateData.display_order,
        status: "active",
      });

      if (existingOrder) {
        throw new BadRequestError(
          "Display order already exists for this highlight type"
        );
      }
    }

    // Update highlight product
    const highlightProduct = await HighlightProductModel.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    ).populate([
      {
        path: "product_id",
        select: "title slug images regular_price special_price status",
      },
      {
        path: "highlight_type_id",
        select: "title title_color display_order",
      },
    ]);

    if (!highlightProduct) {
      throw new NotFoundError("Highlight product not found");
    }

    return createSuccessResponse(highlightProduct.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.HIGHLIGHT.VIEW]);
  if (denied) return denied;

  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Await params and extract ID
    const { id } = await params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new BadRequestError("Invalid highlight product ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete highlight product
    const highlightProduct = await HighlightProductModel.findByIdAndDelete(id);

    if (!highlightProduct) {
      throw new NotFoundError("Highlight product not found");
    }

    return createSuccessResponse({
      message: "Product removed from highlight type successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
