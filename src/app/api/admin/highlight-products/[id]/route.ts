import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { HighlightProductModel } from "@/features/admin/highlight-products/schema/highlightProduct.schema";
import { HighlightProductTypeModel } from "@/features/admin/highlight-products/schema/highlightProductType.schema";
import { ProductModel } from "@/features/admin/products/schema/product.schema";
import {
  updateHighlightProductSchema,
  UpdateHighlightProductInput,
} from "@/features/admin/highlight-products/validation";
import { sendResponse } from "@/utils/sendResponse";
import handleZodError from "@/utils/handleZodError";
import { ZodError } from "zod";
import mongoose from "mongoose";

interface RouteParams {
  params: {
    id: string;
  };
}

/**
 * GET /api/admin/highlight-products/[id]
 * Get a specific highlight product by ID
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();

    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        sendResponse(false, "Invalid highlight product ID"),
        { status: 400 }
      );
    }

    const highlightProduct = await HighlightProductModel.findById(id)
      .populate({
        path: "product_id",
        select: "title slug images regular_price special_price status",
      })
      .populate({
        path: "highlight_type_id",
        select: "title title_color display_order",
      });

    if (!highlightProduct) {
      return NextResponse.json(
        sendResponse(false, "Highlight product not found"),
        { status: 404 }
      );
    }

    return NextResponse.json(
      sendResponse(
        true,
        "Highlight product retrieved successfully",
        highlightProduct
      )
    );
  } catch (error) {
    console.error("Error retrieving highlight product:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to retrieve highlight product"),
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/highlight-products/[id]
 * Update a specific highlight product
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();

    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        sendResponse(false, "Invalid highlight product ID"),
        { status: 400 }
      );
    }

    const body = await request.json();
    const validatedData: UpdateHighlightProductInput =
      updateHighlightProductSchema.parse(body);

    // Get current highlight product
    const currentHighlightProduct = await HighlightProductModel.findById(id);
    if (!currentHighlightProduct) {
      return NextResponse.json(
        sendResponse(false, "Highlight product not found"),
        { status: 404 }
      );
    }

    // Validate highlight type if provided
    if (validatedData.highlight_type_id) {
      const highlightType = await HighlightProductTypeModel.findById(
        validatedData.highlight_type_id
      );
      if (!highlightType) {
        return NextResponse.json(
          sendResponse(false, "Highlight product type not found"),
          { status: 404 }
        );
      }

      // Check max products limit for new highlight type
      if (
        validatedData.highlight_type_id !==
        currentHighlightProduct.highlight_type_id.toString()
      ) {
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
      }
    }

    // Validate product if provided
    if (validatedData.product_id) {
      const product = await ProductModel.findById(validatedData.product_id);
      if (!product) {
        return NextResponse.json(sendResponse(false, "Product not found"), {
          status: 404,
        });
      }

      // Check if product is already in the highlight type (excluding current record)
      const existingHighlightProduct = await HighlightProductModel.findOne({
        _id: { $ne: id },
        highlight_type_id:
          validatedData.highlight_type_id ||
          currentHighlightProduct.highlight_type_id,
        product_id: validatedData.product_id,
      });

      if (existingHighlightProduct) {
        return NextResponse.json(
          sendResponse(
            false,
            "Product is already added to this highlight type"
          ),
          { status: 400 }
        );
      }
    }

    // Check display order if provided
    if (validatedData.display_order) {
      const existingOrder = await HighlightProductModel.findOne({
        _id: { $ne: id },
        highlight_type_id:
          validatedData.highlight_type_id ||
          currentHighlightProduct.highlight_type_id,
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
    }

    const highlightProduct = await HighlightProductModel.findByIdAndUpdate(
      id,
      validatedData,
      { new: true, runValidators: true }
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

    return NextResponse.json(
      sendResponse(
        true,
        "Highlight product updated successfully",
        highlightProduct
      )
    );
  } catch (error) {
    console.error("Error updating highlight product:", error);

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
      sendResponse(false, "Failed to update highlight product"),
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/highlight-products/[id]
 * Remove a product from highlight type
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();

    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        sendResponse(false, "Invalid highlight product ID"),
        { status: 400 }
      );
    }

    const highlightProduct = await HighlightProductModel.findByIdAndDelete(id);

    if (!highlightProduct) {
      return NextResponse.json(
        sendResponse(false, "Highlight product not found"),
        { status: 404 }
      );
    }

    return NextResponse.json(
      sendResponse(true, "Product removed from highlight type successfully")
    );
  } catch (error) {
    console.error("Error removing product from highlight type:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to remove product from highlight type"),
      { status: 500 }
    );
  }
}
