import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { validateRequestBody } from "@/utils/validation";
import { connectToDatabase } from "@/database/db";
import { ProductModel } from "@/database/models";
import { ManufactureModel } from "@/features/admin/products/schema/manufacture.schema";
import { ProductVariantModel } from "@/features/admin/products/schema/productVariant.schema";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Validation schema for manufacture creation
const createManufactureSchema = z.object({
  inputProducts: z
    .array(
      z.object({
        productVariant: z.string().min(1, "Product variant ID is required"),
        quantity: z.number().min(0.01, "Quantity must be greater than 0"),
      })
    )
    .min(1, "At least one input product is required"),
  outputProductVariant: z
    .string()
    .min(1, "Output product variant ID is required"),
  totalOutput: z.number().min(0.01, "Total output must be greater than 0"),
  note: z.string().max(1000, "Note cannot exceed 1000 characters").optional(),
  status: z.enum(["completed", "pending", "cancelled"]).default("pending"),
});

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.MANUFACTURE.VIEW]);
  if (denied) return denied;

  try {
    // Authenticate user and require appropriate role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    if (!session.user.role.includes("admin")) {
      throw new AuthorizationError("Insufficient permissions");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Validate request body
    const manufactureData = await validateRequestBody(
      request,
      createManufactureSchema
    );

    // Connect to database
    await connectToDatabase();

    // Verify that all input product variants and output product variant exist
    const inputVariantIds = manufactureData.inputProducts.map(
      (ip) => ip.productVariant
    );
    const [inputVariants, outputVariant] = await Promise.all([
      ProductVariantModel.find({ _id: { $in: inputVariantIds } }),
      ProductVariantModel.findById(manufactureData.outputProductVariant),
    ]);

    // Check if all input product variants were found
    if (inputVariants.length !== inputVariantIds.length) {
      const foundIds = inputVariants.map((p) => p._id.toString());
      const missingIds = inputVariantIds.filter((id) => !foundIds.includes(id));
      throw new BadRequestError(
        `Input product variant(s) not found: ${missingIds.join(", ")}`
      );
    }

    if (!outputVariant) {
      throw new BadRequestError("Output product variant not found");
    }

    // If status is completed, validate stock availability and update stocks
    if (manufactureData.status === "completed") {
      console.log(
        "Creating manufacture with completed status - checking stock availability"
      );
      // Check if all input variants have sufficient stock
      for (const inputItem of manufactureData.inputProducts) {
        const variant = inputVariants.find(
          (v) => v._id.toString() === inputItem.productVariant
        );
        if (!variant) continue;

        console.log(
          `Checking stock for variant ${variant.SKU}: Available=${variant.stock}, Required=${inputItem.quantity}`
        );

        if (variant.stock < inputItem.quantity) {
          throw new BadRequestError(
            `Insufficient stock for ${variant.SKU}. Available: ${variant.stock}, Required: ${inputItem.quantity}`
          );
        }
      }

      // Create the manufacture record first
      const manufacture = await ManufactureModel.create(manufactureData);
      console.log("Manufacture record created, now updating stocks");

      // Update stocks: deduct from inputs, add to output
      const stockUpdates = manufactureData.inputProducts.map((input: any) => {
        console.log(
          `Deducting ${input.quantity} from variant ${input.productVariant}`
        );
        return ProductVariantModel.findByIdAndUpdate(input.productVariant, {
          $inc: { stock: -input.quantity },
          $set: { updated_at: new Date() },
        });
      });

      // Add output product variant stock
      console.log(
        `Adding ${manufactureData.totalOutput} to output variant ${manufactureData.outputProductVariant}`
      );
      stockUpdates.push(
        ProductVariantModel.findByIdAndUpdate(
          manufactureData.outputProductVariant,
          {
            $inc: { stock: manufactureData.totalOutput },
            $set: { updated_at: new Date() },
          }
        )
      );

      await Promise.all(stockUpdates);
      console.log("All stock updates completed successfully");

      // Populate product details for response
      await manufacture.populate([
        {
          path: "inputProductVariantDetails",
          populate: { path: "product_id", select: "title" },
        },
        {
          path: "outputProductVariantDetails",
          populate: { path: "product_id", select: "title" },
        },
      ]);

      return createSuccessResponse(
        { data: manufacture },
        StatusCodes.CREATED,
        "Manufacture completed successfully and stocks updated"
      );
    }

    // Create the manufacture record (for pending/cancelled status)
    const manufacture = await ManufactureModel.create(manufactureData);

    return createSuccessResponse(
      { data: manufacture },
      StatusCodes.CREATED,
      "Manufacture process created successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(req: NextRequest) {
  try {
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    await connectToDatabase();
    const url = new URL(req.url);
    const params = url.searchParams;

    // ------------------ Filters ------------------
    const filter: any = {};

    // Date range filter for created_at
    const from = params.get("from");
    const to = params.get("to");
    if (from || to) {
      filter.created_at = {};
      if (from) {
        const fromDate = new Date(from);
        if (isNaN(fromDate.getTime())) {
          return createSuccessResponse(
            null,
            StatusCodes.BAD_REQUEST,
            "Invalid 'from' date format."
          );
        }
        filter.created_at.$gte = fromDate;
      }
      if (to) {
        const toDate = new Date(to);
        if (isNaN(toDate.getTime())) {
          return createSuccessResponse(
            null,
            StatusCodes.BAD_REQUEST,
            "Invalid 'to' date format."
          );
        }
        toDate.setHours(23, 59, 59, 999);
        filter.created_at.$lte = toDate;
      }
    }

    // Status filter
    const status = params.get("status");
    if (status && status.toLowerCase() !== "all") {
      filter.status = { $regex: new RegExp(`^${status}$`, "i") };
    }

    // ------------------ Pagination ------------------
    const page = Math.max(1, parseInt(params.get("page") || "1", 10));
    const limit = Math.min(
      100,
      Math.max(1, parseInt(params.get("limit") || "10", 10))
    );
    const skip = (page - 1) * limit;

    // ------------------ Query Search ------------------
    const query = params.get("query");

    if (query) {
      const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escapedQuery, "i");

      const pipeline: any[] = [
        // Lookup input product variants (now handling array)
        {
          $lookup: {
            from: "productvariants",
            localField: "inputProducts.productVariant",
            foreignField: "_id",
            as: "inputProductVariantDetails",
          },
        },
        // Lookup product details for input variants
        {
          $lookup: {
            from: "products",
            localField: "inputProductVariantDetails.product_id",
            foreignField: "_id",
            as: "inputProducts_products",
          },
        },
        // Add product_id to each input variant
        {
          $addFields: {
            inputProductVariantDetails: {
              $map: {
                input: "$inputProductVariantDetails",
                as: "variant",
                in: {
                  $mergeObjects: [
                    "$$variant",
                    {
                      product_id: {
                        $arrayElemAt: [
                          {
                            $filter: {
                              input: "$inputProducts_products",
                              as: "product",
                              cond: {
                                $eq: ["$$product._id", "$$variant.product_id"],
                              },
                            },
                          },
                          0,
                        ],
                      },
                    },
                  ],
                },
              },
            },
          },
        },
        // Lookup output product variant
        {
          $lookup: {
            from: "productvariants",
            localField: "outputProductVariant",
            foreignField: "_id",
            as: "outputProductVariantDetails",
          },
        },
        // Lookup product details for output variant
        {
          $lookup: {
            from: "products",
            localField: "outputProductVariantDetails.product_id",
            foreignField: "_id",
            as: "outputProduct_product",
          },
        },
        {
          $unwind: {
            path: "$outputProductVariantDetails",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $unwind: {
            path: "$outputProduct_product",
            preserveNullAndEmptyArrays: true,
          },
        },
        // Add product_id to output variant
        {
          $addFields: {
            "outputProductVariantDetails.product_id": "$outputProduct_product",
          },
        },
        // Remove temporary fields
        {
          $project: {
            inputProducts_products: 0,
            outputProduct_product: 0,
          },
        },
        // Match conditions including search
        {
          $match: {
            ...filter,
            $or: [
              { note: regex },
              { "inputProductVariantDetails.SKU": regex },
              { "outputProductVariantDetails.SKU": regex },
            ],
          },
        },
        { $sort: { created_at: -1 } },
        { $skip: skip },
        { $limit: limit },
      ];

      const countPipeline: any[] = [
        {
          $lookup: {
            from: "productvariants",
            localField: "inputProducts.productVariant",
            foreignField: "_id",
            as: "inputProductVariantDetails",
          },
        },
        {
          $lookup: {
            from: "productvariants",
            localField: "outputProductVariant",
            foreignField: "_id",
            as: "outputProductVariantDetails",
          },
        },
        {
          $unwind: {
            path: "$outputProductVariantDetails",
            preserveNullAndEmptyArrays: true,
          },
        },
        {
          $match: {
            ...filter,
            $or: [
              { note: regex },
              { "inputProductVariantDetails.SKU": regex },
              { "outputProductVariantDetails.SKU": regex },
            ],
          },
        },
        { $count: "total" },
      ];

      const [manufacturingData, countResult] = await Promise.all([
        ManufactureModel.aggregate(pipeline),
        ManufactureModel.aggregate(countPipeline),
      ]);

      const totalCount = countResult[0]?.total || 0;

      return createSuccessResponse({
        data: manufacturingData,
        pagination: {
          total: totalCount,
          page,
          limit,
          totalPages: Math.ceil(totalCount / limit),
        },
      });
    }

    // ------------------ Query Execution (No Search) ------------------
    const [manufacturingData, totalCount] = await Promise.all([
      ManufactureModel.find(filter)
        .populate("inputProductVariantDetails")
        .populate("outputProductVariantDetails")
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ManufactureModel.countDocuments(filter),
    ]);

    return createSuccessResponse({
      data: manufacturingData,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
