import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { z } from "zod";
import { TemplateSelectionModel } from "@/features/admin/theme/schema/templateSelectionSchema";
import {
  createTemplateSelectionSchema,
  updateTemplateSelectionSchema,
} from "@/features/admin/theme/validation/template.validation";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Check if template selection exists
    let templateSelection = await TemplateSelectionModel.findOne();

    // If no selection exists, create with default template_number: 1
    if (!templateSelection) {
      const defaultSettings = createTemplateSelectionSchema.parse({
        template_number: "1",
      });
      templateSelection = await TemplateSelectionModel.create(defaultSettings);
    }

    return createSuccessResponse(templateSelection.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Authenticate user and require admin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const templateData = await validateRequestBody(
      request,
      updateTemplateSelectionSchema
    );
    console.log(templateData);

    // Connect to database
    await connectToDatabase();

    // Check if template selection exists
    let templateSelection = await TemplateSelectionModel.findOne();

    // If no selection exists, create with provided template_number
    if (!templateSelection) {
      const defaultSettings = createTemplateSelectionSchema.parse({
        template_number: "1",
      });
      templateSelection = await TemplateSelectionModel.create({
        ...defaultSettings,
        ...templateData,
      });
    } else {
      // Update existing selection
      templateSelection = await TemplateSelectionModel.findOneAndUpdate(
        {},
        templateData,
        {
          new: true,
          runValidators: true,
        }
      );
    }

    return createSuccessResponse(templateSelection.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
