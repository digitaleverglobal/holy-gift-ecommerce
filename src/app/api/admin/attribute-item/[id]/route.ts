import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { NotFoundError } from "@/lib/errors/custom-errors";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { AttributeItemModel } from "@/features/admin/attributes/schema/attributeItem.schema";
import { AttributeItemValidation } from "@/features/admin/attributes/validation/attributeItem.validation";

export async function GET({ params }: { params: { id: string } }) {
  try {
    await connectToDatabase();

    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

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
  const denied = await permissionGate([PERMISSIONS.ATTRIBUTE.VIEW]);
  if (denied) return denied;

  try {
    // Validate request body
    const attributeItemData = await validateRequestBody(
      request,
      AttributeItemValidation.updateAttributeItemSchema
    );

    await connectToDatabase();

    // Authenticate and authorize
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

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
  const denied = await permissionGate([PERMISSIONS.ATTRIBUTE.VIEW]);
  if (denied) return denied;

  try {
    await connectToDatabase();

    // Authenticate and authorize
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    // // Check if attribute exists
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
