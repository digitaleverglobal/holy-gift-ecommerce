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

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();

    const { id } = await params;

    const stockAdjustment = await StockAdjustmentModel.findById(id)
      .populate({
        path: "items", // ✅ Virtual population
        populate: {
          path: "product_variant_id", // Adjust field name based on StockAdjustmentItem schema
          model: "ProductVariant",
        },
      })
      .populate("deleted_by", "name email") // optional
      .lean();

    if (!stockAdjustment) {
      throw new NotFoundError("Stock adjustment not found");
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
