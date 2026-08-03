import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { updateSupplierSchema } from "@/features/admin/supplier/validation/supplier.validation";
import { SupplierModel } from "@/features/admin/supplier/schema/supplier.schema";
import mongoose from "mongoose";
import {
  AuthorizationError,
  BadRequestError,
  NotFoundError,
} from "@/lib/errors/custom-errors";

interface RouteParams {
  params: { id: string };
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid supplier ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Find supplier by ID
    const supplier = await SupplierModel.findById(params.id).lean();

    if (!supplier) {
      throw new NotFoundError("Supplier not found");
    }

    return createSuccessResponse(supplier);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid supplier ID format");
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
        throw new BadRequestError("Email already exists");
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
        throw new BadRequestError("Phone number already exists");
      }
    }

    // Update supplier
    const supplier = await SupplierModel.findByIdAndUpdate(
      params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!supplier) {
      throw new NotFoundError("Supplier not found");
    }

    return createSuccessResponse(supplier.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(params.id)) {
      throw new BadRequestError("Invalid supplier ID format");
    }

    // Connect to database
    await connectToDatabase();

    // Delete supplier
    const supplier = await SupplierModel.findByIdAndDelete(params.id);

    if (!supplier) {
      throw new NotFoundError("Supplier not found");
    }

    return createSuccessResponse({ message: "Supplier deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
