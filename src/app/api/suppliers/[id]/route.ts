import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateSupplierSchema } from "@/features/admin/supplier/validation/supplier.validation";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return createSuccessResponse(
        { message: "Invalid supplier ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Find supplier by ID
    const supplier = await SupplierModel.findById(params.id).lean();

    if (!supplier) {
      return createSuccessResponse(
        { message: "Supplier not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(supplier);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return createSuccessResponse(
        { message: "Invalid supplier ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Validate request body
    const updateData = await validateRequestBody(request, updateSupplierSchema);

    // Connect to database
    await connectToDatabase();

    // Check if email is being updated and already exists
    if (updateData.email) {
      const existingSupplier = await SupplierModel.findOne({
        email: updateData.email.toLowerCase(),
        _id: { $ne: params.id },
      });

      if (existingSupplier) {
        return createSuccessResponse(
          { message: "Email already exists" },
          StatusCodes.BAD_REQUEST
        );
      }

      updateData.email = updateData.email.toLowerCase();
    }

    // Check if phone is being updated and already exists
    if (updateData.phone) {
      const existingPhone = await SupplierModel.findOne({
        phone: updateData.phone,
        _id: { $ne: params.id },
      });

      if (existingPhone) {
        return createSuccessResponse(
          { message: "Phone number already exists" },
          StatusCodes.BAD_REQUEST
        );
      }
    }

    // Update supplier
    const supplier = await SupplierModel.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!supplier) {
      return createSuccessResponse(
        { message: "Supplier not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse(supplier.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      return createSuccessResponse(
        { message: "Invalid supplier ID format" },
        StatusCodes.BAD_REQUEST
      );
    }

    // Connect to database
    await connectToDatabase();

    // Delete supplier
    const supplier = await SupplierModel.findByIdAndDelete(params.id);

    if (!supplier) {
      return createSuccessResponse(
        { message: "Supplier not found" },
        StatusCodes.NOT_FOUND
      );
    }

    return createSuccessResponse({ message: "Supplier deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
