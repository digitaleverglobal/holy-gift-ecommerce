import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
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

    // Delete attribute
    await AttributeModel.findByIdAndDelete(params.id);

    return createSuccessResponse(
      { message: "Category deleted successfully", id: params.id },
      200
    );
  } catch (error) {
    return handleApiError(error);
  }
}
