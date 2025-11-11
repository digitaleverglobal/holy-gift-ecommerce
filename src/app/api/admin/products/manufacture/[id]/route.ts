// app/api/manufacturing/[id]/route.ts
import { NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { validateRequestBody } from "@/utils/validation";
import { connectToDatabase } from "@/database/db";
import { ProductModel } from "@/database/models";
import { ManufactureModel } from "@/features/admin/products/schema/manufacture.schema";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";

// Validation schema for manufacture updates
const updateManufactureSchema = z.object({
    inputProducts: z.string().min(1, "Input product ID is required").optional(),
    outputProduct: z.string().min(1, "Output product ID is required").optional(),
    inputUnit: z.number().min(0.01, "Input unit must be greater than 0").optional(),
    totalOutput: z.number().min(0.01, "Total output must be greater than 0").optional(),
    note: z.string().max(1000, "Note cannot exceed 1000 characters").optional().nullable(),
    status: z.enum(["completed", "pending", "cancelled"]).optional(),
});

// Updated schema for status-only updates - now includes all three statuses
const statusUpdateSchema = z.object({
    status: z.enum(["completed", "pending", "cancelled"]),
});

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> },
) {
    try {
        // Authenticate user and require appropriate role
        const session = await getServerAuthSession();
        if (!session || !session.user) {
            throw new AuthorizationError("Unauthorized");
        }

        if (!session.user.role.includes('admin')) {
            throw new AuthorizationError("Insufficient permissions");
        }

        const { id: manufactureId } = await params;
        if (!manufactureId) {
            throw new BadRequestError("Manufacture ID is required");
        }

        // Connect to database
        await connectToDatabase();

        // Check if manufacture record exists
        const existingManufacture = await ManufactureModel.findById(manufactureId);
        if (!existingManufacture) {
            throw new NotFoundError("Manufacture record not found");
        }

        // Parse request body to determine update type
        const requestBody = await request.json();
        const updateData = updateManufactureSchema.parse(requestBody);

        // Update the manufacture record
        const updatedManufacture = await ManufactureModel.findByIdAndUpdate(
            manufactureId,
            { $set: updateData },
            {
                new: true, // Return updated document
                runValidators: true // Run schema validators
            }
        );

        // If you want to populate the product details, you can do:
        // const populatedManufacture = await ManufactureModel.findById(manufactureId)
        //     .populate('inputProductDetails')
        //     .populate('outputProductDetails');

        const successMessage = "Manufacture record updated successfully";

        return createSuccessResponse(
            { data: updatedManufacture },
            StatusCodes.OK,
            successMessage
        );
    } catch (error) {
        console.log(error);
        return handleApiError(error);
    }
}

// Helper function to handle status transitions and validations
async function handleStatusTransition(existingManufacture: any, newStatus: string, isStatusOnlyUpdate: boolean) {
    const currentStatus = existingManufacture.status;

    // If status is not changing, no validation needed
    if (currentStatus === newStatus) {
        return;
    }

    // Additional validation for completing a process
    if (newStatus === "completed") {
        // Verify that input products have sufficient stock
        const inputProduct = await ProductModel.findById(existingManufacture.inputProducts);
        if (!inputProduct) {
            throw new BadRequestError("Input product not found");
        }

        // Check if we have enough stock (considering current stock adjustments)
        const requiredStock = existingManufacture.inputUnit;

        // If moving from cancelled to completed, we need to check current stock
        if (currentStatus === "cancelled") {
            if (inputProduct.stockQuantity < requiredStock) {
                throw new BadRequestError(
                    `Insufficient stock for ${inputProduct.title}. Available: ${inputProduct.stockQuantity}, Required: ${requiredStock}`
                );
            }
        }

        // If moving from pending to completed, check stock normally
        if (currentStatus === "pending") {
            if (inputProduct.stockQuantity < requiredStock) {
                throw new BadRequestError(
                    `Insufficient stock for ${inputProduct.title}. Available: ${inputProduct.stockQuantity}, Required: ${requiredStock}`
                );
            }
        }

        // If moving from completed to completed (no change), no stock check needed
    }

    // Validation for output product stock when moving away from completed status
    if (currentStatus === "completed" && newStatus !== "completed") {
        const outputProduct = await ProductModel.findById(existingManufacture.outputProduct);
        if (!outputProduct) {
            throw new BadRequestError("Output product not found");
        }

        // Check if we have enough output stock to reverse
        if (outputProduct.stockQuantity < existingManufacture.totalOutput) {
            throw new BadRequestError(
                `Insufficient output stock to reverse process. Available: ${outputProduct.stockQuantity}, Required to deduct: ${existingManufacture.totalOutput}`
            );
        }
    }
}

// Helper function to handle stock updates based on status changes
async function handleStockUpdates(existingManufacture: any, updatedManufacture: any, newStatus?: string) {
    const currentStatus = existingManufacture.status;

    // If no status change or no status provided, no stock updates needed
    if (!newStatus || currentStatus === newStatus) {
        return;
    }

    console.log(`Stock update: ${currentStatus} → ${newStatus}`);

    // Handle transitions TO completed status
    if (newStatus === "completed" && currentStatus !== "completed") {
        await updateProductStocks(updatedManufacture);
        console.log(`Applied stock changes: -${updatedManufacture.inputUnit} input, +${updatedManufacture.totalOutput} output`);
    }

    // Handle transitions FROM completed status
    if (currentStatus === "completed" && newStatus !== "completed") {
        await reverseProductStocks(existingManufacture);
        console.log(`Reversed stock changes: +${existingManufacture.inputUnit} input, -${existingManufacture.totalOutput} output`);
    }

    // Handle transitions between pending and cancelled (no stock impact)
    if ((currentStatus === "pending" && newStatus === "cancelled") ||
        (currentStatus === "cancelled" && newStatus === "pending")) {
        console.log("No stock changes for pending <-> cancelled transition");
        return;
    }
}

// Helper function to update product stocks when manufacturing is completed
async function updateProductStocks(manufacture: any) {
    try {
        // Deduct input product stock
        await ProductModel.findByIdAndUpdate(
            manufacture.inputProducts,
            {
                $inc: { stockQuantity: -manufacture.inputUnit },
                $set: { updated_at: new Date() }
            }
        );

        // Add output product stock
        await ProductModel.findByIdAndUpdate(
            manufacture.outputProduct,
            {
                $inc: { stockQuantity: manufacture.totalOutput },
                $set: { updated_at: new Date() }
            }
        );
    } catch (error) {
        console.error("Error updating product stocks:", error);
        throw new Error("Failed to update product stocks");
    }
}

// Helper function to reverse product stocks when manufacturing status changes away from completed
async function reverseProductStocks(manufacture: any) {
    try {
        // Return input product stock
        await ProductModel.findByIdAndUpdate(
            manufacture.inputProducts,
            {
                $inc: { stockQuantity: manufacture.inputUnit },
                $set: { updated_at: new Date() }
            }
        );

        // Deduct output product stock
        await ProductModel.findByIdAndUpdate(
            manufacture.outputProduct,
            {
                $inc: { stockQuantity: -manufacture.totalOutput },
                $set: { updated_at: new Date() }
            }
        );
    } catch (error) {
        console.error("Error reversing product stocks:", error);
        throw new Error("Failed to reverse product stocks");
    }
}

// GET endpoint to fetch a single manufacture record
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerAuthSession();
        if (!session || !session.user) {
            throw new AuthorizationError("Unauthorized");
        }

        const { id: manufactureId } = await params;
        if (!manufactureId) {
            throw new BadRequestError("Manufacture ID is required");
        }

        await connectToDatabase();

        const manufacture = await ManufactureModel.findById(manufactureId)
            .populate("inputProductDetails")
            .populate("outputProductDetails");

        if (!manufacture) {
            throw new NotFoundError("Manufacture record not found");
        }

        return createSuccessResponse(
            { data: manufacture },
            StatusCodes.OK,
            "Manufacture record retrieved successfully"
        );
    } catch (error) {
        return handleApiError(error);
    }
}

// DELETE endpoint to remove a manufacture record
export async function DELETE(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getServerAuthSession();
        if (!session || !session.user) {
            throw new AuthorizationError("Unauthorized");
        }

        if (!session.user.role.includes('admin')) {
            throw new AuthorizationError("Insufficient permissions");
        }

        const { id: manufactureId } = await params;
        if (!manufactureId) {
            throw new BadRequestError("Manufacture ID is required");
        }

        await connectToDatabase();

        const manufacture = await ManufactureModel.findById(manufactureId);
        if (!manufacture) {
            throw new NotFoundError("Manufacture record not found");
        }

        // For completed processes, reverse stock before deletion
        if (manufacture.status === "completed") {
            await reverseProductStocks(manufacture);
        }

        await ManufactureModel.findByIdAndDelete(manufactureId);

        return createSuccessResponse(
            null,
            StatusCodes.OK,
            "Manufacture record deleted successfully"
        );
    } catch (error) {
        return handleApiError(error);
    }
}