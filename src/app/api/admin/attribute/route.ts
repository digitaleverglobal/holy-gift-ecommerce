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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Connect to database
    await connectToDatabase();

    // Fetch all attributes
    const attributes = await AttributeModel.find({})
      .sort({ created_at: -1 })
      .lean();

    // Get item count and variant usage for each attribute
    const { AttributeItemModel } = await import(
      "@/features/admin/attributes/schema/attributeItem.schema"
    );
    const { VariantAttributeModel } = await import(
      "@/features/admin/products/schema/variantAttribute.schema"
    );

    const [itemCounts, variantCounts] = await Promise.all([
      AttributeItemModel.aggregate([
        {
          $group: {
            _id: "$attribute_id",
            count: { $sum: 1 },
          },
        },
      ]),
      VariantAttributeModel.aggregate([
        {
          $group: {
            _id: "$attribute_id",
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    // Create maps for counts
    const itemCountMap: Record<string, number> = {};
    const variantCountMap: Record<string, number> = {};

    itemCounts.forEach((item) => {
      if (item._id) {
        itemCountMap[item._id.toString()] = item.count;
      }
    });

    variantCounts.forEach((item) => {
      if (item._id) {
        variantCountMap[item._id.toString()] = item.count;
      }
    });

    // Add counts to each attribute
    const attributesWithCounts = attributes.map((attribute: any) => {
      const attributeIdString = attribute._id.toString();
      return {
        ...attribute,
        itemCount: itemCountMap[attributeIdString] || 0,
        variantUsageCount: variantCountMap[attributeIdString] || 0,
      };
    });

    return createSuccessResponse({ attributes: attributesWithCounts });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.ATTRIBUTE.VIEW]);
  if (denied) return denied;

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
