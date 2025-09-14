import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { HighlightProductModel } from "@/features/admin/highlight-products/schema/highlightProduct.schema";
import { HighlightProductTypeModel } from "@/features/admin/highlight-products/schema/highlightProductType.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import {
  createHighlightProductSchema,
  CreateHighlightProductInput,
} from "@/features/admin/highlight-products/validation";
import { sendResponse } from "@/utils/sendResponse";
import handleZodError from "@/utils/handleZodError";
import { ZodError } from "zod";

/**
 * GET /api/admin/highlight-products
 * Get all highlight products with optional filtering
 */
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const highlightTypeId = searchParams.get("highlight_type_id");
    const status = searchParams.get("status");
    const includeProduct = searchParams.get("include_product") === "true";

    // Build query
    const query: any = {};
    if (highlightTypeId) {
      query.highlight_type_id = highlightTypeId;
    }
    if (status && (status === "active" || status === "inactive")) {
      query.status = status;
    }

    let highlightProducts;

    if (includeProduct) {
      // Get highlight products with product details
      highlightProducts = await HighlightProductModel.find(query)
        .populate({
          path: "product_id",
          select: "title slug images regular_price special_price status",
        })
        .populate({
          path: "highlight_type_id",
          select: "title title_color display_order",
        })
        .sort({ highlight_type_id: 1, display_order: 1 });
    } else {
      // Get only highlight products
      highlightProducts = await HighlightProductModel.find(query).sort({
        highlight_type_id: 1,
        display_order: 1,
      });
    }

    return NextResponse.json(
      sendResponse(
        true,
        "Highlight products retrieved successfully",
        highlightProducts
      )
    );
  } catch (error) {
    console.error("Error retrieving highlight products:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to retrieve highlight products"),
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/highlight-products
 * Add a product to a highlight product type
 */
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const validatedData: CreateHighlightProductInput =
      createHighlightProductSchema.parse(body);

    // Check if highlight type exists
    const highlightType = await HighlightProductTypeModel.findById(
      validatedData.highlight_type_id
    );
    if (!highlightType) {
      return NextResponse.json(
        sendResponse(false, "Highlight product type not found"),
        { status: 404 }
      );
    }

    // Check if product exists
    const product = await ProductModel.findById(validatedData.product_id);
    if (!product) {
      return NextResponse.json(sendResponse(false, "Product not found"), {
        status: 404,
      });
    }

    // Check if product is already in this highlight type
    const existingHighlightProduct = await HighlightProductModel.findOne({
      highlight_type_id: validatedData.highlight_type_id,
      product_id: validatedData.product_id,
    });

    if (existingHighlightProduct) {
      return NextResponse.json(
        sendResponse(false, "Product is already added to this highlight type"),
        { status: 400 }
      );
    }

    // Check if max products limit is reached
    const currentProductCount = await HighlightProductModel.countDocuments({
      highlight_type_id: validatedData.highlight_type_id,
      status: "active",
    });

    if (currentProductCount >= highlightType.max_products) {
      return NextResponse.json(
        sendResponse(
          false,
          `Maximum ${highlightType.max_products} products allowed for this highlight type`
        ),
        { status: 400 }
      );
    }

    // Check if display order already exists for this highlight type
    const existingOrder = await HighlightProductModel.findOne({
      highlight_type_id: validatedData.highlight_type_id,
      display_order: validatedData.display_order,
      status: "active",
    });

    if (existingOrder) {
      return NextResponse.json(
        sendResponse(
          false,
          "Display order already exists for this highlight type"
        ),
        { status: 400 }
      );
    }

    const highlightProduct = new HighlightProductModel(validatedData);
    await highlightProduct.save();

    // Populate the saved document
    await highlightProduct.populate([
      {
        path: "product_id",
        select: "title slug images regular_price special_price status",
      },
      {
        path: "highlight_type_id",
        select: "title title_color display_order",
      },
    ]);

    return NextResponse.json(
      sendResponse(
        true,
        "Product added to highlight type successfully",
        highlightProduct
      ),
      { status: 201 }
    );
  } catch (error) {
    console.error("Error adding product to highlight type:", error);

    if (error instanceof ZodError) {
      return NextResponse.json(sendResponse(false, handleZodError(error)), {
        status: 400,
      });
    }

    if (error instanceof Error && error.name === "ValidationError") {
      return NextResponse.json(sendResponse(false, error.message), {
        status: 400,
      });
    }

    return NextResponse.json(
      sendResponse(false, "Failed to add product to highlight type"),
      { status: 500 }
    );
  }
}
