import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { authenticateRequest, requireRole } from "@/lib/middleware/auth";
import { NotFoundError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { AttributeModel } from "@/features/admin/attributes/schema/attribute.schema";
import { AttributeValidation } from "@/features/admin/attributes/validation/attribute.validation";
import { AttributeItemModel } from "@/features/admin/attributes/schema/attributeItem.schema";
import { AttributeItemValidation } from "@/features/admin/attributes/validation/attributeItem.validation";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();

    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    const attributeItemId = params.id;

    const attributeItem = await AttributeItemModel.findById(attributeItemId);

    if (!attributeItem) {
      throw new NotFoundError("Attribute item not found");
    }

    return createSuccessResponse(attributeItem.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Validate request body
    const attributeItemData = await validateRequestBody(
      request,
      AttributeItemValidation.updateAttributeItemSchema
    );

    await connectToDatabase();

    // Authenticate and authorize
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Check if the admin exists
    const existingAttributeItem = await AttributeItemModel.findById(params.id);
    if (!existingAttributeItem) {
      throw new NotFoundError("Attribute item not found");
    }

    // Update fields
    Object.assign(existingAttributeItem, attributeItemData);
    await existingAttributeItem.save();

    return createSuccessResponse(existingAttributeItem.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();

    // Authenticate and authorize
    const user = await authenticateRequest(request);
    requireRole(user, "superadmin", "admin");

    // Check if attribute exists
    const attributeItem = await AttributeItemModel.findById(params.id);
    if (!attributeItem) {
      throw new NotFoundError("Attribute item not found.");
    }

    // Delete attribute
    await AttributeItemModel.findByIdAndDelete(params.id);

    return createSuccessResponse(
      { message: "Attribute item deleted successfully", id: params.id },
      200
    );
  } catch (error) {
    return handleApiError(error);
  }
}
