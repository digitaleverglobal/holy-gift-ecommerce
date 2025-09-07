import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { AlreadyExistsError } from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { AttributeModel } from "@/features/admin/attributes/schema/attribute.schema";
import { AttributeValidation } from "@/features/admin/attributes/validation/attribute.validation";

export async function GET() {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Fetch all attributes
    const attributes = await AttributeModel.find({})
      .sort({ created_at: -1 })
      .lean();

    return createSuccessResponse({ attributes });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }
    // Validate request body
    const attributeData = await validateRequestBody(
      request,
      AttributeValidation.createAttributeSchema
    );
    // Connect to database
    await connectToDatabase();
    const isExist = await AttributeModel.findOne({
      attribute_name: attributeData.attribute_name,
    });
    if (isExist) {
      throw new AlreadyExistsError("Attribute already exists");
    }

    // Create user using Mongoose model
    const newAttribute = new AttributeModel(attributeData);
    await newAttribute.save();
    // Revalidate the path to update the cache
    revalidatePath("/admin/product-management/attributes");
    return createSuccessResponse(newAttribute.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
