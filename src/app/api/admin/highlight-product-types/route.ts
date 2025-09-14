import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { HighlightProductTypeModel } from "@/features/admin/highlight-products/schema/highlightProductType.schema";
import { HighlightProductModel } from "@/features/admin/highlight-products/schema/highlightProduct.schema";
import {
  createHighlightProductTypeSchema,
  CreateHighlightProductTypeInput,
} from "@/features/admin/highlight-products/validation";
import { sendResponse } from "@/utils/sendResponse";
import handleZodError from "@/utils/handleZodError";
import { ZodError } from "zod";

/**
 * GET /api/admin/highlight-product-types
 * Get all highlight product types with their products
 */
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const includeProducts = searchParams.get("include_products") === "true";

    // Build query
    const query: any = {};
    if (status && (status === "active" || status === "inactive")) {
      query.status = status;
    }

    let highlightTypes;

    if (includeProducts) {
      // Get highlight types with their associated products
      highlightTypes = await HighlightProductTypeModel.aggregate([
        { $match: query },
        { $sort: { display_order: 1 } },
        {
          $lookup: {
            from: "highlightproducts",
            let: { typeId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ["$highlight_type_id", "$$typeId"] },
                  status: "active",
                },
              },
              { $sort: { display_order: 1 } },
              {
                $lookup: {
                  from: "products",
                  localField: "product_id",
                  foreignField: "_id",
                  as: "product",
                  pipeline: [
                    {
                      $project: {
                        title: 1,
                        slug: 1,
                        images: 1,
                        regular_price: 1,
                        special_price: 1,
                        status: 1,
                      },
                    },
                  ],
                },
              },
              {
                $unwind: {
                  path: "$product",
                  preserveNullAndEmptyArrays: false,
                },
              },
            ],
            as: "products",
          },
        },
      ]);
    } else {
      // Get only highlight types
      highlightTypes = await HighlightProductTypeModel.find(query).sort({
        display_order: 1,
      });
    }

    return NextResponse.json(
      sendResponse(
        true,
        "Highlight product types retrieved successfully",
        highlightTypes
      )
    );
  } catch (error) {
    console.error("Error retrieving highlight product types:", error);
    return NextResponse.json(
      sendResponse(false, "Failed to retrieve highlight product types"),
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/highlight-product-types
 * Create a new highlight product type
 */
export async function POST(request: NextRequest) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const validatedData: CreateHighlightProductTypeInput =
      createHighlightProductTypeSchema.parse(body);

    // Check if display order already exists for active types
    const existingType = await HighlightProductTypeModel.findOne({
      display_order: validatedData.display_order,
      status: "active",
    });

    if (existingType) {
      return NextResponse.json(
        sendResponse(
          false,
          "Display order already exists for active highlight product types"
        ),
        { status: 400 }
      );
    }

    const highlightType = new HighlightProductTypeModel(validatedData);
    await highlightType.save();

    return NextResponse.json(
      sendResponse(
        true,
        "Highlight product type created successfully",
        highlightType
      ),
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating highlight product type:", error);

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
      sendResponse(false, "Failed to create highlight product type"),
      { status: 500 }
    );
  }
}
