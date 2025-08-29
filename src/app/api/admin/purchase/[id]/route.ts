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
import { ProductModel, ProductVariantModel } from "@/database/models";
import { PurchaseItemModel } from "@/features/admin/purchase/schema/purchaseItemSchema";

interface RouteParams {
  params: Promise<{ id: string }>;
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
    const { id } = await params;

    // Find purchase by ID
    const purchase = await PurchaseModel.findById(id)
      .populate({
        path: "supplier_id",
        model: SupplierModel,
        select: "-__v",
      })
      .populate({
        path: "items", // virtual field from Purchase -> PurchaseItem
        populate: {
          path: "product_variant_id",
          model: ProductVariantModel,
          select: "-__v",
          populate: {
            path: "product_id",
            model: ProductModel,
            select: "-__v",
          },
        },
      })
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

    // Validate request body
    const updateData = await validateRequestBody(request, updatePurchaseSchema);

    await connectToDatabase();
    const paramsResolved = await params;

    // Separate purchase core fields and items
    const { items, ...purchaseCore } = updateData;

    // Get the existing purchase to compare supplier_payable_amount
    const existingPurchase = await PurchaseModel.findById(paramsResolved.id);
    if (!existingPurchase) {
      throw new NotFoundError("Purchase not found");
    }

    // Calculate difference in supplier_payable_amount
    const amountDifference =
      Number(purchaseCore.supplier_payable_amount) -
      Number(existingPurchase.supplier_payable_amount);

    // Update supplier's previous_due, supplier_due_now, and supplier_total_due
    if (amountDifference !== 0) {
      await SupplierModel.findByIdAndUpdate(
        purchaseCore.supplier_id,
        {
          $inc: {
            previous_due: amountDifference,
            supplier_due_now: amountDifference,
            supplier_total_due: amountDifference,
          },
        },
        { new: true }
      );
    }

    // Update purchase (without items)
    const purchase = await PurchaseModel.findByIdAndUpdate(
      paramsResolved.id,
      purchaseCore,
      { new: true, runValidators: true }
    );

    if (!purchase) {
      throw new NotFoundError("Purchase not found");
    }

    // If items provided → replace all purchase items
    if (items && items.length > 0) {
      // Delete old items
      await PurchaseItemModel.deleteMany({ purchase_id: purchase._id });

      // Insert new items
      const newItems = items.map((item: any) => ({
        ...item,
        purchase_id: purchase._id,
      }));
      await PurchaseItemModel.insertMany(newItems);
    }

    // Populate supplier + items + product variants
    const updatedPurchase = await PurchaseModel.findById(purchase._id)
      .populate({ path: "supplier_id", model: SupplierModel, select: "-__v" })
      .populate({
        path: "items",
        populate: {
          path: "product_variant_id",
          model: ProductVariantModel,
          select: "-__v",
        },
      });

    return createSuccessResponse(updatedPurchase?.toJSON());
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
    const { id } = await params;

    // Find and delete the purchase
    const purchase = await PurchaseModel.findByIdAndDelete(id);

    if (!purchase) {
      throw new NotFoundError("Purchase not found");
    }

    // Delete all related purchase items
    await PurchaseItemModel.deleteMany({ purchase_id: purchase._id });

    return createSuccessResponse({
      message: "Purchase and its items deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
