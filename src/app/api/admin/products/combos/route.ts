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
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import {
  createProductComboSchema,
  paginationSchema,
} from "@/features/admin/products/validation/productCombo.validation";
import { ProductComboModel } from "@/features/admin/products/schema/productCombo.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import { StatusCodes } from "http-status-codes";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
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

    // Connect to database
    await connectToDatabase();

    // Check if summary is requested
    const searchParams = new URL(request.url).searchParams;
    const summary = searchParams.get("summary");

    if (summary === "true") {
      // Return summary data
      const [totalCombos, uniqueComboProducts, totalComboItems] =
        await Promise.all([
          ProductComboModel.countDocuments(),
          ProductComboModel.distinct("combo_product_id"),
          ProductComboModel.countDocuments(),
        ]);

      const summaryData = {
        total_combo_items: totalCombos,
        combo_products: uniqueComboProducts.length,
        total_items_in_combos: totalComboItems,
      };

      return createSuccessResponse(summaryData);
    }

    // Regular listing with pagination
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Get filter parameters
    const combo_product_id = searchParams.get("combo_product_id");
    const product_id = searchParams.get("product_id");

    // Build filter object
    const filter: any = {};

    // Filter by combo product
    if (combo_product_id) {
      filter.combo_product_id = combo_product_id;
    }

    // Filter by product
    if (product_id) {
      filter.product_id = product_id;
    }

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch product combos with pagination and populate references
    const [productCombos, total] = await Promise.all([
      ProductComboModel.find(filter)
        .populate("combo_product_id", "title SKU type")
        .populate("product_id", "title SKU regular_price")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      ProductComboModel.countDocuments(filter),
    ]);

    const response = {
      product_combos: productCombos,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        combo_product_id: combo_product_id || null,
        product_id: product_id || null,
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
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

    // Validate request body
    const comboData = await validateRequestBody(
      request,
      createProductComboSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if combo product exists and is a combo type
    const comboProduct = await ProductModel.findById(
      comboData.combo_product_id
    );
    if (!comboProduct) {
      throw new BadRequestError("Combo product not found");
    }

    if (comboProduct.type !== "combo") {
      throw new BadRequestError(
        "Product must be of type 'combo' to add combo items"
      );
    }

    // Check if individual product exists
    const product = await ProductModel.findById(comboData.product_id);
    if (!product) {
      throw new BadRequestError("Product not found");
    }

    // Prevent adding combo product to itself
    if (comboData.combo_product_id === comboData.product_id) {
      throw new BadRequestError("Cannot add a combo product to itself");
    }

    // Check if this combination already exists
    const existingCombo = await ProductComboModel.findOne({
      combo_product_id: comboData.combo_product_id,
      product_id: comboData.product_id,
    });

    if (existingCombo) {
      throw new BadRequestError("This product is already part of this combo");
    }

    // Create product combo using Mongoose model
    const productCombo = new ProductComboModel(comboData);
    await productCombo.save();

    // Populate references before returning
    await productCombo.populate([
      { path: "combo_product_id", select: "title SKU type" },
      { path: "product_id", select: "title SKU regular_price" },
    ]);

    return createSuccessResponse(productCombo.toJSON(), "Product combo created successfully", StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
