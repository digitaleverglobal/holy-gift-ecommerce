// app/api/manufacturing/[id]/route.ts
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest } from "next/server";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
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

// Validation schema for manufacture updates
const updateManufactureSchema = z.object({
  inputProducts: z
    .array(
      z.object({
        productVariant: z.string().min(1, "Product variant ID is required"),
        quantity: z.number().min(0.01, "Quantity must be greater than 0"),
      })
    )
    .min(1, "At least one input product is required")
    .optional(),
  outputProductVariant: z
    .string()
    .min(1, "Output product variant ID is required")
    .optional(),
  totalOutput: z
    .number()
    .min(0.01, "Total output must be greater than 0")
    .optional(),
  note: z
    .string()
    .max(1000, "Note cannot exceed 1000 characters")
    .optional()
    .nullable(),
  status: z.enum(["completed", "pending", "cancelled"]).optional(),
});

// Updated schema for status-only updates - now includes all three statuses
const statusUpdateSchema = z.object({
  status: z.enum(["completed", "pending", "cancelled"]),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    // Store old status for stock management
    const oldStatus = existingManufacture.status;
    const newStatus = updateData.status || oldStatus;

    // If manufacture data (input/output products or quantities) changed and status is/was completed,
    // we need to reverse old stock changes and apply new ones
    const isDataChanged =
      updateData.inputProducts ||
      updateData.outputProductVariant ||
      updateData.totalOutput;

    if (isDataChanged && oldStatus === "completed") {
      // First reverse the old stock changes
      await reverseProductStocks(existingManufacture);
    }

    // Validate new product variants exist if they're being updated
    if (updateData.inputProducts) {
      const inputVariantIds = updateData.inputProducts.map(
        (ip) => ip.productVariant
      );
      const inputVariants = await ProductVariantModel.find({
        _id: { $in: inputVariantIds },
      });

      if (inputVariants.length !== inputVariantIds.length) {
        throw new BadRequestError(
          "One or more input product variants not found"
        );
      }
    }

    if (updateData.outputProductVariant) {
      const outputVariant = await ProductVariantModel.findById(
        updateData.outputProductVariant
      );
      if (!outputVariant) {
        throw new BadRequestError("Output product variant not found");
      }
    }

    // Handle status change validations
    if (newStatus !== oldStatus) {
      await handleStatusTransition(
        existingManufacture,
        newStatus,
        !isDataChanged
      );
    }

    // Update the manufacture record
    const updatedManufacture = await ManufactureModel.findByIdAndUpdate(
      manufactureId,
      { $set: updateData },
      {
        new: true, // Return updated document
        runValidators: true, // Run schema validators
      }
    );

    if (!updatedManufacture) {
      throw new NotFoundError("Failed to update manufacture record");
    }

    // Apply stock updates based on status
    console.log(
      `Stock update logic - oldStatus: ${oldStatus}, newStatus: ${newStatus}, isDataChanged: ${isDataChanged}`
    );

    if (isDataChanged && newStatus === "completed") {
      // Apply new stock changes with updated data
      console.log("Applying new stock changes after data update");
      await updateProductStocks(updatedManufacture);
    } else if (
      !isDataChanged &&
      newStatus === "completed" &&
      oldStatus !== "completed"
    ) {
      // Status changed to completed without data changes
      console.log("Applying stock changes - status changed to completed");
      await updateProductStocks(updatedManufacture);
    } else if (
      oldStatus === "completed" &&
      newStatus !== "completed" &&
      !isDataChanged
    ) {
      // Status changed from completed without data changes
      console.log("Reversing stock changes - status changed from completed");
      await reverseProductStocks(existingManufacture);
    }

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
async function handleStatusTransition(
  existingManufacture: any,
  newStatus: string,
  isStatusOnlyUpdate: boolean
) {
  const currentStatus = existingManufacture.status;

  // If status is not changing, no validation needed
  if (currentStatus === newStatus) {
    return;
  }

  // Additional validation for completing a process
  if (newStatus === "completed") {
    // Verify that all input product variants have sufficient stock
    const inputVariantIds = existingManufacture.inputProducts.map(
      (ip: any) => ip.productVariant
    );
    const inputVariants = await ProductVariantModel.find({
      _id: { $in: inputVariantIds },
    });

    if (inputVariants.length !== inputVariantIds.length) {
      throw new BadRequestError("One or more input product variants not found");
    }

    // Check stock for each input product variant
    for (const inputItem of existingManufacture.inputProducts) {
      const variant = inputVariants.find(
        (v) => v._id.toString() === inputItem.productVariant.toString()
      );
      if (!variant) continue;

      const requiredStock = inputItem.quantity;

      // If moving from cancelled or pending to completed, check stock
      if (currentStatus !== "completed") {
        if (variant.stock < requiredStock) {
          throw new BadRequestError(
            `Insufficient stock for ${variant.SKU}. Available: ${variant.stock}, Required: ${requiredStock}`
          );
        }
      }
    }
  }

  // Validation for output product variant stock when moving away from completed status
  if (currentStatus === "completed" && newStatus !== "completed") {
    const outputVariant = await ProductVariantModel.findById(
      existingManufacture.outputProductVariant
    );
    if (!outputVariant) {
      throw new BadRequestError("Output product variant not found");
    }

    // Check if we have enough output stock to reverse
    if (outputVariant.stock < existingManufacture.totalOutput) {
      throw new BadRequestError(
        `Insufficient output stock to reverse process. Available: ${outputVariant.stock}, Required to deduct: ${existingManufacture.totalOutput}`
      );
    }
  }
}

// Helper function to handle stock updates based on status changes
async function handleStockUpdates(
  existingManufacture: any,
  updatedManufacture: any,
  newStatus?: string
) {
  const currentStatus = existingManufacture.status;

  // If no status change or no status provided, no stock updates needed
  if (!newStatus || currentStatus === newStatus) {
    return;
  }

  console.log(`Stock update: ${currentStatus} → ${newStatus}`);

  // Handle transitions TO completed status
  if (newStatus === "completed" && currentStatus !== "completed") {
    await updateProductStocks(updatedManufacture);
    const totalInput = updatedManufacture.inputProducts.reduce(
      (sum: number, ip: any) => sum + ip.quantity,
      0
    );
    console.log(
      `Applied stock changes: -${totalInput} total input, +${updatedManufacture.totalOutput} output`
    );
  }

  // Handle transitions FROM completed status
  if (currentStatus === "completed" && newStatus !== "completed") {
    await reverseProductStocks(existingManufacture);
    const totalInput = existingManufacture.inputProducts.reduce(
      (sum: number, ip: any) => sum + ip.quantity,
      0
    );
    console.log(
      `Reversed stock changes: +${totalInput} total input, -${existingManufacture.totalOutput} output`
    );
  }

  // Handle transitions between pending and cancelled (no stock impact)
  if (
    (currentStatus === "pending" && newStatus === "cancelled") ||
    (currentStatus === "cancelled" && newStatus === "pending")
  ) {
    console.log("No stock changes for pending <-> cancelled transition");
    return;
  }
}

// Helper function to update product stocks when manufacturing is completed
async function updateProductStocks(manufacture: any) {
  try {
    console.log(
      "updateProductStocks called with manufacture:",
      manufacture._id
    );

    // Deduct stock for all input product variants
    const stockUpdates = manufacture.inputProducts.map((input: any) => {
      console.log(
        `Deducting stock: variant=${input.productVariant}, quantity=${input.quantity}`
      );
      return ProductVariantModel.findByIdAndUpdate(input.productVariant, {
        $inc: { stock: -input.quantity },
        $set: { updated_at: new Date() },
      });
    });

    // Add output product variant stock
    console.log(
      `Adding output stock: variant=${manufacture.outputProductVariant}, quantity=${manufacture.totalOutput}`
    );
    stockUpdates.push(
      ProductVariantModel.findByIdAndUpdate(manufacture.outputProductVariant, {
        $inc: { stock: manufacture.totalOutput },
        $set: { updated_at: new Date() },
      })
    );

    await Promise.all(stockUpdates);
    console.log("updateProductStocks completed successfully");
  } catch (error) {
    console.error("Error updating product variant stocks:", error);
    throw new Error("Failed to update product variant stocks");
  }
}

// Helper function to reverse product stocks when manufacturing status changes away from completed
async function reverseProductStocks(manufacture: any) {
  try {
    console.log(
      "reverseProductStocks called with manufacture:",
      manufacture._id
    );

    // Return stock for all input product variants
    const stockUpdates = manufacture.inputProducts.map((input: any) => {
      console.log(
        `Returning stock: variant=${input.productVariant}, quantity=${input.quantity}`
      );
      return ProductVariantModel.findByIdAndUpdate(input.productVariant, {
        $inc: { stock: input.quantity },
        $set: { updated_at: new Date() },
      });
    });

    // Deduct output product variant stock
    console.log(
      `Deducting output stock: variant=${manufacture.outputProductVariant}, quantity=${manufacture.totalOutput}`
    );
    stockUpdates.push(
      ProductVariantModel.findByIdAndUpdate(manufacture.outputProductVariant, {
        $inc: { stock: -manufacture.totalOutput },
        $set: { updated_at: new Date() },
      })
    );

    await Promise.all(stockUpdates);
    console.log("reverseProductStocks completed successfully");
  } catch (error) {
    console.error("Error reversing product variant stocks:", error);
    throw new Error("Failed to reverse product variant stocks");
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const { id: manufactureId } = await params;
    if (!manufactureId) {
      throw new BadRequestError("Manufacture ID is required");
    }

    await connectToDatabase();

    const manufacture = await ManufactureModel.findById(manufactureId)
      .populate({
        path: "inputProductVariantDetails",
        populate: { path: "product_id", select: "title" },
      })
      .populate({
        path: "outputProductVariantDetails",
        populate: { path: "product_id", select: "title" },
      });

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
  const denied = await permissionGate([PERMISSIONS.MANUFACTURE.VIEW]);
  if (denied) return denied;

  try {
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
