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
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import mongoose from "mongoose";
import { z } from "zod";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// Schema for status update
const statusSchema = z.object({
  status: z.enum(["active", "inactive"], {
    message: "Status must be either 'active' or 'inactive'",
  }),
});

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const denied = await permissionGate([PERMISSIONS.PRODUCT.EDIT]);
  if (denied) return denied;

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

    // Parse and validate request body
    const body = await request.json();
    const validationResult = statusSchema.safeParse(body);

    if (!validationResult.success) {
      throw new BadRequestError(
        validationResult.error.issues[0]?.message || "Invalid status value"
      );
    }

    const { status } = validationResult.data;

    // Connect to database
    await connectToDatabase();
    // Fetch product first so we can check campaign flag before changing status
    const product = await ProductModel.findById(id);

    if (!product) {
      throw new NotFoundError("Product not found");
    }

    // Prevent deactivating a product that is part of a campaign
    if (status === "inactive" && product.is_campaigned_product) {
      throw new BadRequestError(
        "Cannot deactivate this product because it is currently part of a campaign"
      );
    }

    // Safe to update
    product.status = status;
    await product.save();

    await product.populate([
      { path: "category_id", select: "title" },
      { path: "brand", select: "title" },
    ]);

    return createSuccessResponse(product.toJSON(), 200);
  } catch (error) {
    return handleApiError(error);
  }
}
