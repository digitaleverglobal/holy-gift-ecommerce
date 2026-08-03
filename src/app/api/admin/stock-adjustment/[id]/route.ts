import { connectToDatabase } from "@/database/db";
import { StockAdjustmentModel } from "@/features/admin/stock-adjustment/schema/stockAdjustmentModel";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { StatusCodes } from "http-status-codes";
import { NextRequest } from "next/server";
import { StockAdjustmentItemModel } from "@/features/admin/stock-adjustment/schema/stockAdjustmentItemModel";
import { ProductVariantModel } from "@/database/models";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { AttributeItemModel } from "@/features/admin/attributes/schema/attributeItem.schema";
import { AttributeModel } from "@/features/admin/attributes/schema/attribute.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }
    await connectToDatabase();

    const { id } = await params;

    const stockAdjustment = await StockAdjustmentModel.findById(id)
      .populate({
        path: "items", // ✅ Virtual population
        model: StockAdjustmentItemModel,
        populate: {
          path: "product_variant_id", // Adjust field name based on StockAdjustmentItem schema
          model: ProductVariantModel,
          populate: {
            path: "product_id",
            model: ProductModel,
            select: "title",
          },
        },
      })
      .populate("deleted_by", "name email") // optional
      .lean();

    if (!stockAdjustment) {
      throw new NotFoundError("Stock adjustment not found");
    }

    // ✅ Populate variant attributes for each item
    const adjustmentData = stockAdjustment as any;
    if (adjustmentData.items && adjustmentData.items.length > 0) {
      for (const item of adjustmentData.items) {
        if (item.product_variant_id && item.product_variant_id._id) {
          const variantAttributes = await VariantAttributeModel.find({
            variant_id: item.product_variant_id._id,
          })
            .populate({
              path: "attribute_id",
              model: AttributeModel,
              select: "name",
            })
            .populate({
              path: "attribute_item_id",
              model: AttributeItemModel,
              select: "item_name",
            })
            .lean();

          item.product_variant_id.attributes = variantAttributes;
        }
      }
    }

    return createSuccessResponse(stockAdjustment, StatusCodes.OK);
  } catch (error: any) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // ✅ Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();
    const { id } = await params;

    const stockAdjustment = await StockAdjustmentModel.findById(id);

    if (!stockAdjustment) {
      throw new NotFoundError("Stock adjustment not found");
    }

    // ✅ If already deleted, return success without modifying again
    if (stockAdjustment.is_deleted) {
      return createSuccessResponse({
        message: "Stock adjustment already deleted",
      });
    }

    // ✅ Soft delete
    stockAdjustment.is_deleted = true;
    stockAdjustment.deleted_at = new Date();
    stockAdjustment.deleted_by = session.user.id;

    await stockAdjustment.save();

    return createSuccessResponse({
      message: "Stock adjustment deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
