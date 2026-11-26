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
import { AttributeModel } from "@/features/admin/attributes/schema/attribute.schema";
import { AttributeValidation } from "@/features/admin/attributes/validation/attribute.validation";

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

    const attributeId = params.id;

    const attribute = await AttributeModel.findById(attributeId);

    if (!attribute) {
      throw new NotFoundError("Attribute not found");
    }

    return createSuccessResponse(attribute.toJSON());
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
    const categoryData = await validateRequestBody(
      request,
      AttributeValidation.updateAttributeSchema
    );

    await connectToDatabase();

    // Authenticate and authorize
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Check if the admin exists
    const existingAttribute = await AttributeModel.findById(params.id);
    if (!existingAttribute) {
      throw new NotFoundError("Attribute not found");
    }

    // Update fields
    Object.assign(existingAttribute, categoryData);
    await existingAttribute.save();

    return createSuccessResponse(existingAttribute.toJSON());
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

    // Check if attribute exists
    const attribute = await AttributeModel.findById(params.id);
    if (!attribute) {
      throw new NotFoundError("Attribute not found.");
    }

    // Check if attribute is used in any variant attributes
    const { VariantAttributeModel } = await import(
      "@/features/admin/products/schema/variantAttribute.schema"
    );
    const variantAttributeCount = await VariantAttributeModel.countDocuments({
      attribute_id: params.id,
    });

    if (variantAttributeCount > 0) {
      throw new Error(
        `Cannot delete attribute. It is used in ${variantAttributeCount} product variant${
          variantAttributeCount > 1 ? "s" : ""
        }. Please remove it from variants first.`
      );
    }

    // Check if attribute has any attribute items
    const { AttributeItemModel } = await import(
      "@/features/admin/attributes/schema/attributeItem.schema"
    );
    const attributeItemCount = await AttributeItemModel.countDocuments({
      attribute_id: params.id,
    });

    if (attributeItemCount > 0) {
      throw new Error(
        `Cannot delete attribute. It has ${attributeItemCount} attribute item${
          attributeItemCount > 1 ? "s" : ""
        }. Please delete the items first.`
      );
    }

    // Delete attribute
    await AttributeModel.findByIdAndDelete(params.id);

    return createSuccessResponse(
      { message: "Attribute deleted successfully", id: params.id },
      200
    );
  } catch (error) {
    return handleApiError(error);
  }
}
