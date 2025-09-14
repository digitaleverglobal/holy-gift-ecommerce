import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { HighlightProductTypeModel } from "@/features/admin/highlight-products/schema/highlightProductType.schema";
import { HighlightProductModel } from "@/features/admin/highlight-products/schema/highlightProduct.schema";
import {
  updateHighlightProductTypeSchema,
  UpdateHighlightProductTypeInput,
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
 * GET /api/admin/highlight-product-types/[id]
 * Get a specific highlight product type by ID
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();

    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        sendResponse(false, "Invalid highlight product type ID"),
        { status: 400 }
      );
    }

    const highlightType = await HighlightProductTypeModel.findById(id);

    if (!highlightType) {
      return NextResponse.json(
        sendResponse(false, "Highlight product type not found"),
        { status: 404 }
      );
    }

    return NextResponse.json(
      sendResponse(
        true,
        "Highlight product type retrieved successfully",
        highlightType
      )
    );
  } catch (error) {
    console.error("Error retrieving highlight product type:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to retrieve highlight product type"),
      { status: 500 }
    );
  }
}

/**
 * PUT /api/admin/highlight-product-types/[id]
 * Update a specific highlight product type
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();

    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        sendResponse(false, "Invalid highlight product type ID"),
        { status: 400 }
      );
    }

    const body = await request.json();
    const validatedData: UpdateHighlightProductTypeInput =
      updateHighlightProductTypeSchema.parse(body);

    // Check if display order already exists for other active types
    if (validatedData.display_order) {
      const existingType = await HighlightProductTypeModel.findOne({
        _id: { $ne: id },
        display_order: validatedData.display_order,
        status: "active",
      });

      if (existingType) {
        return NextResponse.json(
          sendResponse(
            false,
            "Display order already exists for another active highlight product type"
          ),
          { status: 400 }
        );
      }
    }

    const highlightType = await HighlightProductTypeModel.findByIdAndUpdate(
      id,
      validatedData,
      { new: true, runValidators: true }
    );

    if (!highlightType) {
      return NextResponse.json(
        sendResponse(false, "Highlight product type not found"),
        { status: 404 }
      );
    }

    return NextResponse.json(
      sendResponse(
        true,
        "Highlight product type updated successfully",
        highlightType
      )
    );
  } catch (error) {
    console.error("Error updating highlight product type:", error);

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
      sendResponse(false, "Failed to update highlight product type"),
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/highlight-product-types/[id]
 * Delete a specific highlight product type
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    await connectToDatabase();

    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json(
        sendResponse(false, "Invalid highlight product type ID"),
        { status: 400 }
      );
    }

    // Check if there are associated highlight products
    const associatedProducts = await HighlightProductModel.countDocuments({
      highlight_type_id: id,
    });

    if (associatedProducts > 0) {
      return NextResponse.json(
        sendResponse(
          false,
          "Cannot delete highlight product type with associated products. Please remove all products first."
        ),
        { status: 400 }
      );
    }

    const highlightType = await HighlightProductTypeModel.findByIdAndDelete(id);

    if (!highlightType) {
      return NextResponse.json(
        sendResponse(false, "Highlight product type not found"),
        { status: 404 }
      );
    }

    return NextResponse.json(
      sendResponse(true, "Highlight product type deleted successfully")
    );
  } catch (error) {
    console.error("Error deleting highlight product type:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to delete highlight product type"),
      { status: 500 }
    );
  }
}
