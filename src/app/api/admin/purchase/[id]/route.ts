import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { PurchaseModel } from "@/features/admin/purchase/schema/purchaseSchema";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { updatePurchaseSchema } from "@/features/admin/purchase/validation/purchaseValidation";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import { ProductVariantModel } from "@/database/models";

interface RouteParams {
  params: { id: string };
}

// ✅ GET /api/admin/purchase/:id
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();

    // Find purchase by ID with product + supplier populated
    const purchase = await PurchaseModel.findById(params.id)
      .populate("product_id")
      .populate("supplier_id")
      .lean();

    if (!purchase) {
      throw new NotFoundError("Purchase not found");
    }

    return createSuccessResponse(purchase);
  } catch (error) {
    return handleApiError(error);
  }
}

// ✅ PUT /api/admin/purchase/:id
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body against Zod schema
    const updateData = await validateRequestBody(request, updatePurchaseSchema);

    await connectToDatabase();

    // Update purchase
    const purchase = await PurchaseModel.findByIdAndUpdate(
      params.id,
      updateData,
      {
        new: true,
        runValidators: true,
      }
    )
      .populate({ path: "supplier_id", model: SupplierModel, select: "-__v" })
      .populate({
        path: "product_variant_id",
        model: ProductVariantModel,
        select: "-__v",
      });

    if (!purchase) {
      throw new NotFoundError("Purchase not found");
    }

    return createSuccessResponse(purchase.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

// ✅ DELETE /api/admin/purchase/:id
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    await connectToDatabase();

    // ⚠️ Example: If you want to block deleting purchases that are linked somewhere,
    // you’d check references here (similar to how you checked Role in UserModel).
    // For now we allow direct delete.

    const purchase = await PurchaseModel.findByIdAndDelete(params.id);

    if (!purchase) {
      throw new NotFoundError("Purchase not found");
    }

    return createSuccessResponse({ message: "Purchase deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
