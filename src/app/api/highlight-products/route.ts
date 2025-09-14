import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { HighlightProductTypeModel } from "@/features/admin/highlight-products/schema/highlightProductType.schema";
import { sendResponse } from "@/utils/sendResponse";

/**
 * GET /api/highlight-products
 * Public API to fetch highlight product types with their products for frontend display
 */
export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();

    // Get active highlight types with their products
    const highlightTypes = await HighlightProductTypeModel.aggregate([
      {
        $match: {
          status: "active",
        },
      },
      {
        $sort: {
          display_order: 1,
        },
      },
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
                    $match: {
                      status: "active",
                    },
                  },
                  {
                    $project: {
                      title: 1,
                      slug: 1,
                      images: 1,
                      regular_price: 1,
                      special_price: 1,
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
            {
              $project: {
                _id: 1,
                display_order: 1,
                product: 1,
              },
            },
          ],
          as: "products",
        },
      },
      {
        $project: {
          title: 1,
          title_color: 1,
          display_order: 1,
          max_products: 1,
          products: 1,
        },
      },
    ]);

    // Filter out highlight types with no products
    const filteredHighlightTypes = highlightTypes.filter(
      (type) => type.products.length > 0
    );

    return NextResponse.json(
      sendResponse(
        true,
        "Highlight products retrieved successfully",
        filteredHighlightTypes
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
