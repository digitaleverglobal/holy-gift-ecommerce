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
import { updateProductComboSchema } from "@/features/admin/products/validation/productCombo.validation";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";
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
      throw new BadRequestError("Invalid product combo ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find product combo by ID with populated references
    const productCombo = await ProductComboModel.findById(id)
      .populate("combo_product_id", "title SKU type")
      .populate("product_id", "title SKU regular_price")
      .lean();

    if (!productCombo) {
      throw new NotFoundError("Product combo not found");
    }

    return createSuccessResponse(productCombo);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.PRODUCT.CREATE, PERMISSIONS.PRODUCT.EDIT]);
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
      throw new BadRequestError("Invalid product combo ID format");
    }

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateProductComboSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if updating combo would create a duplicate
    if (updateData.combo_product_id && updateData.product_id) {
      const existingCombo = await ProductComboModel.findOne({
        combo_product_id: updateData.combo_product_id,
        product_id: updateData.product_id,
        _id: { $ne: id },
      });

      if (existingCombo) {
        throw new BadRequestError("This product is already part of this combo");
      }
    }

    // Update product combo
    const productCombo = await ProductComboModel.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    ).populate([
      { path: "combo_product_id", select: "title SKU type" },
      { path: "product_id", select: "title SKU regular_price" },
    ]);

    if (!productCombo) {
      throw new NotFoundError("Product combo not found");
    }

    return createSuccessResponse(productCombo.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.PRODUCT.EDIT, PERMISSIONS.PRODUCT.DELETE]);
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
      throw new BadRequestError("Invalid product combo ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete product combo
    const productCombo = await ProductComboModel.findByIdAndDelete(id);

    if (!productCombo) {
      throw new NotFoundError("Product combo not found");
    }

    return createSuccessResponse({
      message: "Product combo deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
