import { connectToDatabase } from "@/database/db";
import { ProductVariantModel } from "@/database/models";
import { StockAdjustmentModel } from "@/features/admin/stock-adjustment/schema/stockAdjustmentModel";
import { stockAdjustmentSchema } from "@/features/admin/stock-adjustment/validation/stockValidationSchema";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AppError,
  AuthorizationError,
  NotFoundError,
} from "@/lib/errors/custom-errors";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { ErrorCodes } from "@/lib/types/api";
import { StockAdjustmentItemModel } from "@/features/admin/stock-adjustment/schema/stockAdjustmentItemModel";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { paginationSchema } from "@/features/auth/validation/user.validation";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { VariantAttributeModel } from "@/features/admin/products/schema/variantAttribute.schema";
import { AttributeItemModel } from "@/features/admin/attributes/schema/attributeItem.schema";
import { AttributeModel } from "@/features/admin/attributes/schema/attribute.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // ✅ Authenticate (admin/superadmin)
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // ✅ Connect DB
    await connectToDatabase();

    // ✅ Parse query params
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order, search } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    const skip = (page - 1) * limit;

    // ✅ Extract extra filters
    const startDate = searchParams.get("start_date"); // ISO string
    const endDate = searchParams.get("end_date");
    const adjustmentType = searchParams.get("type"); // increase/decrease
    const productVariant = searchParams.get("product_variant"); // id or keyword

    // ✅ Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // ✅ Build adjustment filter (for StockAdjustment)
    const adjustmentFilter: Record<string, any> = {
      is_deleted: false, // 🚀 only active records
    };
    if (startDate || endDate) {
      adjustmentFilter.created_at = {};
      if (startDate) adjustmentFilter.created_at.$gte = new Date(startDate);
      if (endDate) adjustmentFilter.created_at.$lte = new Date(endDate);
    }

    // ✅ Build item filter (for StockAdjustmentItem)
    const itemFilter: Record<string, any> = {};
    if (adjustmentType) {
      itemFilter.adjustment_type = adjustmentType;
    }

    if (productVariant) {
      if (/^[0-9a-fA-F]{24}$/.test(productVariant)) {
        // Looks like an ObjectId
        itemFilter.product_variant_id = productVariant;
      } else {
        // keyword search inside ProductVariant
        const variants = await ProductVariantModel.find({
          name: { $regex: productVariant, $options: "i" },
        }).select("_id");
        itemFilter.product_variant_id = { $in: variants.map((v) => v._id) };
      }
    }

    if (search) {
      // search inside note
      adjustmentFilter.$or = [{ note: { $regex: search, $options: "i" } }];
    }

    // ✅ Fetch stock adjustments with populated items
    const adjustments = await StockAdjustmentModel.find(adjustmentFilter)
      .populate({
        path: "items", // virtual
        model: StockAdjustmentItemModel,
        match: itemFilter,
        populate: {
          path: "product_variant_id",
          model: ProductVariantModel,
          select: "-__v",
          populate: {
            path: "product_id",
            model: ProductModel,
            select: "title",
          },
        },
      })
      .populate({
        path: "deleted_by",
        model: AdminModel,
        select: "name email",
      })
      .select("-__v")
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .lean();

    // ✅ Populate variant attributes for each item
    for (const adjustment of adjustments) {
      if (adjustment.items && adjustment.items.length > 0) {
        for (const item of adjustment.items as any[]) {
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
    }

    // Filter out adjustments that have no items after match
    const filteredAdjustments = adjustments.filter(
      (adj) => adj.items.length > 0
    );

    // ✅ Count total for pagination (respect is_deleted filter too)
    const total = await StockAdjustmentModel.countDocuments(adjustmentFilter);

    // ✅ Response
    const response = {
      adjustments: filteredAdjustments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    return createSuccessResponse(response, StatusCodes.OK);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // 1. Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // 2. Validate body
    const data = await validateRequestBody(request, stockAdjustmentSchema);

    // 3. DB connection
    await connectToDatabase();

    // 4. Create stock adjustment master record
    const stockAdjustment = await StockAdjustmentModel.create({
      note: data.note,
    });

    // 5. For each item -> create StockAdjustmentItem + update ProductVariant stock
    const adjustmentItems = await Promise.all(
      data.items.map(async (item) => {
        // Find product variant
        const productVariant = await ProductVariantModel.findById(
          item.product_variant_id
        );
        if (!productVariant)
          throw new NotFoundError("Product variant not found");

        // Apply adjustment
        if (item.adjustment_type === "increase") {
          productVariant.stock += item.adjustment_quantity;
        } else {
          if (productVariant.stock < item.adjustment_quantity) {
            throw new AppError(
              `Insufficient stock for variant ${productVariant._id}. Available: ${productVariant.stock}`,
              StatusCodes.BAD_REQUEST,
              ErrorCodes.BAD_REQUEST
            );
          }
          productVariant.stock -= item.adjustment_quantity;
        }

        await productVariant.save();

        // Create StockAdjustmentItem
        return StockAdjustmentItemModel.create({
          stock_id: stockAdjustment._id,
          product_variant_id: item.product_variant_id,
          adjustment_type: item.adjustment_type,
          adjustment_quantity: item.adjustment_quantity,
        });
      })
    );

    // 🔹 After adjustmentItems is available, log the activity
    await logUserActivity(request, {
      userId: session.user._id,
      role: session.user.role,
      actionType: "update",
      entityType: "stock-adjustment",
      entityId: stockAdjustment._id,
      description: `Adjusted stock for ${adjustmentItems.length} variants`,
      ipAddress:
        request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
        "unknown",
      userAgent: request.headers.get("user-agent") || "unknown",
      metadata: {
        adjustmentItems: data.items.map((item) => ({
          product_variant_id: item.product_variant_id,
          adjustment_type: item.adjustment_type,
          adjustment_quantity: item.adjustment_quantity,
        })),
      },
    });

    // 6. Populate virtual items
    const populatedAdjustment = await StockAdjustmentModel.findById(
      stockAdjustment._id
    )
      .populate({
        path: "items",
        model: StockAdjustmentItemModel,
        populate: { path: "product_variant_id", model: ProductVariantModel },
      })
      .lean();

    return createSuccessResponse(populatedAdjustment);
  } catch (error) {
    return handleApiError(error);
  }
}
