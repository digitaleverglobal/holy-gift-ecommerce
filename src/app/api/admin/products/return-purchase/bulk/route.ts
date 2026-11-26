// app/api/return-purchases/bulk/route.ts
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

// Validation schema for bulk deletion
const bulkDeleteReturnPurchasesSchema = z.object({
    ids: z.array(z.string().min(1, "ID is required")).min(1, "At least one ID is required"),
});

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.PURCHASE.RETURN]);
  if (denied) return denied;

    try {
        // Authenticate user
        const session = await getServerAuthSession();
        if (!session || !session.user) {
            throw new AuthorizationError("Unauthorized");
        }

        // Check permissions
        if (!session.user.role.includes('admin') && !session.user.role.includes('manager')) {
            throw new AuthorizationError("Insufficient permissions");
        }

        // Validate request body
        const { ids } = await validateRequestBody(
            request,
            bulkDeleteReturnPurchasesSchema
        );

        // Connect to database
        await connectToDatabase();

        // Validate all IDs
        const validIds = ids.filter(id => Types.ObjectId.isValid(id));
        if (validIds.length === 0) {
            throw new BadRequestError("No valid return purchase IDs provided");
        }

        const returnPurchaseIds = validIds.map(id => new Types.ObjectId(id));

        // Find all return purchases to be deleted
        const returnPurchases = await ReturnPurchaseModel.find({
            _id: { $in: returnPurchaseIds }
        });

        if (returnPurchases.length === 0) {
            throw new NotFoundError("No return purchases found with the provided IDs");
        }

        // Check for completed exchange returns that cannot be deleted
        const completedExchanges = returnPurchases.filter(
            rp => rp.type === "exchange" && rp.status === "completed"
        );

        if (completedExchanges.length > 0) {
            throw new BadRequestError(
                `Cannot delete ${completedExchanges.length} completed exchange returns. Please revert them to pending first.`
            );
        }

        // Handle deletion for all return purchases
        const deletionResults = await handleBulkReturnPurchaseDeletion(returnPurchases);

        // Delete the return purchases
        const deleteResult = await ReturnPurchaseModel.deleteMany({
            _id: { $in: returnPurchaseIds }
        });

        return createSuccessResponse(
            {
                deletedCount: deleteResult.deletedCount,
                details: deletionResults,
            },
            StatusCodes.OK,
            `Successfully deleted ${deleteResult.deletedCount} return purchase(s)`
        );

    } catch (error) {
        console.log("Error in bulk delete return purchases:", error);
        return handleApiError(error);
    }
}

// Helper function to handle bulk deletion logic
async function handleBulkReturnPurchaseDeletion(returnPurchases: any[]) {
    const session = await ReturnPurchaseModel.startSession();
    const results = {
        successful: 0,
        failed: 0,
        errors: [] as string[],
    };

    try {
        session.startTransaction();

        for (const returnPurchase of returnPurchases) {
            try {
                // Reverse stock adjustments based on return type and status
                if (returnPurchase.type === "return-to-supplier") {
                    // Reverse stock deduction and supplier due adjustments
                    for (const item of returnPurchase.items) {
                        await ProductVariantModel.findByIdAndUpdate(
                            item.variant_id,
                            { $inc: { stock: item.return_unit } },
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
                    // Add back damaged stock
                    for (const item of returnPurchase.items) {
                        await ProductVariantModel.findByIdAndUpdate(
                            item.variant_id,
                            { $inc: { stock: item.return_unit } },
                            { session, new: true }
                        );
                    }

                } else if (returnPurchase.type === "exchange") {
                    // For pending exchanges, add back the original stock deduction
                    for (const item of returnPurchase.items) {
                        await ProductVariantModel.findByIdAndUpdate(
                            item.variant_id,
                            { $inc: { stock: item.return_unit } },
                            { session, new: true }
                        );
                    }
                }

                results.successful++;
            } catch (error) {
                results.failed++;
                if (error instanceof Error) {
                    results.errors.push(`Failed to process return purchase ${returnPurchase._id}: ${error.message}`);
                } else {
                    results.errors.push(`Failed to process return purchase ${returnPurchase._id}: ${String(error)}`);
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

    return results;
}