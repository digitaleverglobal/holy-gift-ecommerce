import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import {
  AlreadyExistsError,
  ValidationError,
} from "@/lib/errors/custom-errors";
import { revalidatePath } from "next/cache";
import { AttributeItemModel } from "@/features/admin/attributes/schema/attributeItem.schema";
import { AttributeItemValidation } from "@/features/admin/attributes/validation/attributeItem.validation";
import { StatusCodes } from "http-status-codes";

export async function GET() {
  try {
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

    // Fetch all attributes
    const attributes = await AttributeItemModel.find({})
      .sort({ created_at: -1 })
      .lean();

    return createSuccessResponse({ attributes });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.ATTRIBUTE.VIEW]);
  if (denied) return denied;

  try {
    // Authenticate and authorize
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate body
    const body = await validateRequestBody(
      request,
      AttributeItemValidation.createAttributeItemSchema
    );

    // Connect to DB
    await connectToDatabase();

    // Split comma-separated item_name string into an array
    const rawNames = body.item_name
      .split(",")
      .map((name: string) => name.trim())
      .filter((name: string) => name.length > 0);

    if (rawNames.length === 0) {
      throw new ValidationError("No valid attribute item names provided");
    }

    // Check for existing items
    const existingItems = await AttributeItemModel.find({
      item_name: { $in: rawNames },
    }).lean();

    const existingNames = new Set(existingItems.map((item) => item.item_name));

    const newItems = rawNames
      .filter((name) => !existingNames.has(name))
      .map((name) => ({
        item_name: name,
        attribute_id: body.attribute_id,
      }));

    if (newItems.length === 0) {
      throw new AlreadyExistsError("All attribute items already exist");
    }

    // Insert new items
    const createdItems = await AttributeItemModel.insertMany(newItems);

    // Revalidate path
    revalidatePath("/admin/product-management/attributes");

    return createSuccessResponse(
      { created: createdItems },
      StatusCodes.CREATED,
      "Attribute items created successfully"
    );
  } catch (error) {
    console.log(error);
    return handleApiError(error);
  }
}
