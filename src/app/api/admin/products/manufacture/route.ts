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