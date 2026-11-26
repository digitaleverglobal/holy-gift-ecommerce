// app/api/return-purchases/[id]/route.ts
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { StatusCodes } from "http-status-codes";
import { Types } from "mongoose";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, BadRequestError, NotFoundError } from "@/lib/errors/custom-errors";
import { validateRequestBody } from "@/utils/validation";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";
import { ReturnPurchaseModel } from "@/features/admin/purchase/schema/return-purchse-schema-and-types";
import { ProductVariantModel } from "@/database/models";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import { z } from "zod";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Validation schema for status update
const updateReturnPurchaseStatusSchema = z.object({
    status: z.enum(["pending", "completed"], {
        error: "Invalid status value. Valid values are 'pending' and 'completed'."
    }),
});

interface RouteParams {
    params: Promise<{ id: string }>;
}
// app/api/return-purchases/[id]/route.ts (GET method)
export async function GET(
    request: NextRequest,
    { params }: RouteParams
) {
    try {
        const { id } = await params;

        // Authenticate user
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

        // Validate ID format
        if (!Types.ObjectId.isValid(id)) {
            throw new BadRequestError("Invalid return purchase ID");
        }

        const returnPurchaseId = new Types.ObjectId(id);

        // Find the return purchase with full population
        const returnPurchase = await ReturnPurchaseModel.findById(returnPurchaseId)
            .populate({
                path: "supplier_id",
                select: "name email phone address previous_due",
            })
            .populate({
                path: "items.variant_id",
                select: "SKU regular_price special_price stock image_url barcode unit_price product_unit",
            })
            .populate({
                path: "items.product_id",
                select: "title images slug status type category_id brand",
                populate: [
                    { path: "category_id", select: "name" },
                    { path: "brand", select: "name" },
                ],
            })
            .populate({
                path: "created_by",
                select: "name email",
            });
        if (!returnPurchase) {
            throw new NotFoundError("Return purchase not found");
        }

        return createSuccessResponse(
            {
                returnPurchase: {
                    id: returnPurchase._id,
                    type: returnPurchase.type,
                    status: returnPurchase.status,
                    return_total: returnPurchase.return_total,
                    date: returnPurchase.date,
                    invoice_no: returnPurchase.invoice_no,
                    suppliers_returnable_amount: returnPurchase.suppliers_returnable_amount,
                    supplier_due_now: returnPurchase.supplier_due_now,
                    supplier_total_due: returnPurchase.supplier_total_due,
                    supplier_returned_amount: returnPurchase.supplier_returned_amount,
                    supplier: returnPurchase.supplier_id,
                    items: returnPurchase.items,
                    note: returnPurchase.note,
                    created_by: returnPurchase.created_by,
                    created_at: returnPurchase.created_at,
                    updated_at: returnPurchase.updated_at,
                },
            },
            StatusCodes.OK,
            "Return purchase retrieved successfully"
        );

    } catch (error) {
        console.log("Error fetching return purchase:", error);
        return handleApiError(error);
    }
}
export async function PATCH(
    request: NextRequest,
    { params }: RouteParams
) {
  const denied = await permissionGate([PERMISSIONS.PURCHASE.RETURN]);
  if (denied) return denied;

    try {
        const { id } = await params;

        // Authenticate user
        const session = await getServerAuthSession();
        if (!session || !session.user) {
            throw new AuthorizationError("Unauthorized");
        }

        // Check permissions
        if (!session.user.role.includes('admin') && !session.user.role.includes('manager')) {
            throw new AuthorizationError("Insufficient permissions");
        }

        // Safe mode check - return empty data if active
        if (await isSafeModeActive()) {
            return createSuccessResponse([]);
        }

        // Validate request body
        const updateData = await validateRequestBody(
            request,
            updateReturnPurchaseStatusSchema
        );

        // Connect to database
        await connectToDatabase();

        // Validate ID format
        if (!Types.ObjectId.isValid(id)) {
            throw new BadRequestError("Invalid return purchase ID");
        }

        const returnPurchaseId = new Types.ObjectId(id);

        // Find the return purchase
        const returnPurchase = await ReturnPurchaseModel.findById(returnPurchaseId);
        if (!returnPurchase) {
            throw new NotFoundError("Return purchase not found");
        }

        // Validate if status update is allowed
        if (returnPurchase.type !== "exchange") {
            throw new BadRequestError("Status can only be updated for exchange returns");
        }

        // If updating to completed, handle stock adjustments
        if (updateData.status === "completed" && returnPurchase.status === "pending") {
            await handleCompleteReturnPurchase(returnPurchase);
        }

        // If reverting to pending from completed, reverse stock adjustments
        if (updateData.status === "pending" && returnPurchase.status === "completed") {
            await handleRevertToPending(returnPurchase);
        }

        // Update the return purchase status
        returnPurchase.status = updateData.status;
        returnPurchase.updated_at = new Date();

        await returnPurchase.save();

        // Populate the updated return purchase
        await returnPurchase.populateAll();

        return createSuccessResponse(
            {
                returnPurchase: {
                    id: returnPurchase._id,
                    type: returnPurchase.type,
                    status: returnPurchase.status,
                    return_total: returnPurchase.return_total,
                    date: returnPurchase.date,
                    invoice_no: returnPurchase.invoice_no,
                    supplier: returnPurchase.supplier_id,
                    items: returnPurchase.items,
                    note: returnPurchase.note,
                    created_by: returnPurchase.created_by,
                    created_at: returnPurchase.created_at,
                    updated_at: returnPurchase.updated_at,
                },
            },
            StatusCodes.OK,
            `Return purchase ${updateData.status === "completed" ? "completed" : "set to pending"} successfully`
        );

    } catch (error) {
        console.log("Error updating return purchase status:", error);
        return handleApiError(error);
    }
}

// Helper function to handle completion of return purchase
async function handleCompleteReturnPurchase(returnPurchase: any) {
    const session = await ReturnPurchaseModel.startSession();

    try {
        session.startTransaction();

        // For exchange returns, we need to handle stock adjustments
        // When exchange is completed, we should add the returned items back to stock
        // and potentially handle the exchanged items

        for (const item of returnPurchase.items) {
            // Add returned items back to stock (since they were deducted when created)
            await ProductVariantModel.findByIdAndUpdate(
                item.variant_id,
                { $inc: { stock: item.return_unit } },
                { session, new: true }
            );
        }

        // If there's supplier involvement in exchange, handle supplier updates
        if (returnPurchase.supplier_id && returnPurchase.type === "exchange") {
            // For exchange completion, you might want to update supplier records
            // This depends on your business logic for exchanges
            console.log(`Exchange ${returnPurchase._id} completed with supplier ${returnPurchase.supplier_id}`);
        }

        await session.commitTransaction();
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
}

// Helper function to revert from completed to pending
async function handleRevertToPending(returnPurchase: any) {
    const session = await ReturnPurchaseModel.startSession();

    try {
        session.startTransaction();

        // Reverse the stock adjustments made during completion
        for (const item of returnPurchase.items) {
            // Remove the stock that was added during completion
            await ProductVariantModel.findByIdAndUpdate(
                item.variant_id,
                { $inc: { stock: -item.return_unit } },
                { session, new: true }
            );
        }

        await session.commitTransaction();
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
}


// app/api/return-purchases/[id]/route.ts (DELETE method)
export async function DELETE(
    request: NextRequest,
    { params }: RouteParams
) {
  const denied = await permissionGate([PERMISSIONS.PURCHASE.RETURN]);
  if (denied) return denied;

    try {
        const { id } = await params;

        // Authenticate user
        const session = await getServerAuthSession();
        if (!session || !session.user) {
            throw new AuthorizationError("Unauthorized");
        }

        // Check permissions
        if (!session.user.role.includes('admin') && !session.user.role.includes('manager')) {
            throw new AuthorizationError("Insufficient permissions");
        }

        // Safe mode check - return empty data if active
        if (await isSafeModeActive()) {
            return createSuccessResponse([]);
        }

        // Connect to database
        await connectToDatabase();

        // Validate ID format
        if (!Types.ObjectId.isValid(id)) {
            throw new BadRequestError("Invalid return purchase ID");
        }

        const returnPurchaseId = new Types.ObjectId(id);

        // Find the return purchase
        const returnPurchase = await ReturnPurchaseModel.findById(returnPurchaseId);
        if (!returnPurchase) {
            throw new NotFoundError("Return purchase not found");
        }

        // Check if deletion is allowed based on status and type
        if (returnPurchase.status === "completed" && returnPurchase.type === "exchange") {
            throw new BadRequestError("Cannot delete completed exchange returns. Please revert to pending first.");
        }

        // Handle stock reversal and supplier updates before deletion
        await handleReturnPurchaseDeletion(returnPurchase);

        // Delete the return purchase
        await ReturnPurchaseModel.findByIdAndDelete(returnPurchaseId);

        return createSuccessResponse(
            {},
            StatusCodes.OK,
            "Return purchase deleted successfully"
        );

    } catch (error) {
        console.log("Error deleting return purchase:", error);
        return handleApiError(error);
    }
}

// Helper function to handle deletion logic
async function handleReturnPurchaseDeletion(returnPurchase: any) {
    const session = await ReturnPurchaseModel.startSession();

    try {
        session.startTransaction();

        // Reverse stock adjustments based on return type and status
        if (returnPurchase.type === "return-to-supplier") {
            // For return-to-supplier, we need to reverse the stock deduction
            // and handle supplier due adjustments
            for (const item of returnPurchase.items) {
                await ProductVariantModel.findByIdAndUpdate(
                    item.variant_id,
                    { $inc: { stock: item.return_unit } }, // Add back the returned stock
                    { session, new: true }
                );
            }

            // Reverse supplier due adjustments
            if (returnPurchase.supplier_id && returnPurchase.supplier_returned_amount) {
                await SupplierModel.findByIdAndUpdate(
                    returnPurchase.supplier_id,
                    {
                        $inc: {
                            previous_due: returnPurchase.supplier_returned_amount
                        }
                    },
                    { session, new: true }
                );
            }

        } else if (returnPurchase.type === "damage") {
            // For damage returns, we need to add back the damaged stock
            for (const item of returnPurchase.items) {
                await ProductVariantModel.findByIdAndUpdate(
                    item.variant_id,
                    { $inc: { stock: item.return_unit } }, // Add back the damaged stock
                    { session, new: true }
                );
            }

        } else if (returnPurchase.type === "exchange") {
            // For exchange returns, handle based on status
            if (returnPurchase.status === "completed") {
                // For completed exchanges, we need to reverse the stock adjustments
                for (const item of returnPurchase.items) {
                    await ProductVariantModel.findByIdAndUpdate(
                        item.variant_id,
                        { $inc: { stock: -item.return_unit } }, // Remove the stock that was added during completion
                        { session, new: true }
                    );
                }
            } else {
                // For pending exchanges, just add back the original stock deduction
                for (const item of returnPurchase.items) {
                    await ProductVariantModel.findByIdAndUpdate(
                        item.variant_id,
                        { $inc: { stock: item.return_unit } }, // Add back the returned stock
                        { session, new: true }
                    );
                }
            }
        }

        await session.commitTransaction();
    } catch (error) {
        await session.abortTransaction();
        throw error;
    } finally {
        session.endSession();
    }
}