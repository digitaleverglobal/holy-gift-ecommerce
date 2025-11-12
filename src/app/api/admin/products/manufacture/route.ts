import { NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, BadRequestError } from "@/lib/errors/custom-errors";
import { validateRequestBody } from "@/utils/validation";
import { connectToDatabase } from "@/database/db";
import { ProductModel } from "@/database/models";
import { ManufactureModel } from "@/features/admin/products/schema/manufacture.schema";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";

// Validation schema for manufacture creation
const createManufactureSchema = z.object({
    inputProducts: z.string().min(1, "Input product ID is required"),
    outputProduct: z.string().min(1, "Output product ID is required"),
    inputUnit: z.number().min(0.01, "Input unit must be greater than 0"),
    totalOutput: z.number().min(0.01, "Total output must be greater than 0"),
    note: z.string().max(1000, "Note cannot exceed 1000 characters").optional(),
    status: z.enum(["completed", "pending", "cancelled"]).default("pending"),
});



export async function POST(request: NextRequest) {
    try {
        // Authenticate user and require appropriate role
        const session = await getServerAuthSession();
        if (!session || !session.user) {
            throw new AuthorizationError("Unauthorized");
        }


        if (!session.user.role.includes('admin')) {
            throw new AuthorizationError("Insufficient permissions");
        }

        // Validate request body
        const manufactureData = await validateRequestBody(
            request,
            createManufactureSchema
        );

        // Connect to database
        await connectToDatabase();

        // Verify that input and output products exist
        const [inputProduct, outputProduct] = await Promise.all([
            ProductModel.findById(manufactureData.inputProducts),
            ProductModel.findById(manufactureData.outputProduct),
        ]);

        if (!inputProduct) {
            throw new BadRequestError("Input product not found");
        }

        if (!outputProduct) {
            throw new BadRequestError("Output product not found");
        }

        const averageOutputPerUnit =
            manufactureData?.inputUnit > 0 && manufactureData?.totalOutput > 0
                ? (manufactureData?.totalOutput / manufactureData?.inputUnit).toFixed(2)
                : "0";
        // Create the manufacture record
        const manufacture = await ManufactureModel.create({ ...manufactureData, averageOutputPerUnit });

        // Populate the product details
        // await manufacture.populate([
        //     { path: "inputProductDetails", select: "title sku category_id" },
        //     { path: "outputProductDetails", select: "title sku category_id" },
        // ]);


        return createSuccessResponse(
            {},
            StatusCodes.CREATED,
            "Manufacture process created successfully"
        );
    } catch (error) {
        return handleApiError(error);
    }
}



export async function GET(req: NextRequest) {
    try {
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
                // Lookup input product
                {
                    $lookup: {
                        from: "products",
                        localField: "inputProducts",
                        foreignField: "_id",
                        as: "inputProductDetails",
                    },
                },
                {
                    $unwind: {
                        path: "$inputProductDetails",
                        preserveNullAndEmptyArrays: true,
                    },
                },
                // Lookup output product
                {
                    $lookup: {
                        from: "products",
                        localField: "outputProduct",
                        foreignField: "_id",
                        as: "outputProductDetails",
                    },
                },
                {
                    $unwind: {
                        path: "$outputProductDetails",
                        preserveNullAndEmptyArrays: true,
                    },
                },
                // Match conditions including search
                {
                    $match: {
                        ...filter,
                        $or: [
                            { note: regex },
                            { "inputProductDetails.title": regex },
                            { "outputProductDetails.title": regex },
                            { "inputProductDetails.SKU": regex },
                            { "outputProductDetails.SKU": regex },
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
                        from: "products",
                        localField: "inputProducts",
                        foreignField: "_id",
                        as: "inputProductDetails",
                    },
                },
                {
                    $unwind: {
                        path: "$inputProductDetails",
                        preserveNullAndEmptyArrays: true,
                    },
                },
                {
                    $lookup: {
                        from: "products",
                        localField: "outputProduct",
                        foreignField: "_id",
                        as: "outputProductDetails",
                    },
                },
                {
                    $unwind: {
                        path: "$outputProductDetails",
                        preserveNullAndEmptyArrays: true,
                    },
                },
                {
                    $match: {
                        ...filter,
                        $or: [
                            { note: regex },
                            { "inputProductDetails.title": regex },
                            { "outputProductDetails.title": regex },
                            { "inputProductDetails.SKU": regex },
                            { "outputProductDetails.SKU": regex },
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
                .populate("inputProductDetails")
                .populate("outputProductDetails")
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