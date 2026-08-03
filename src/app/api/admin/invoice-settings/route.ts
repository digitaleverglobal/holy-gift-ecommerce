// pages/api/invoice-settings/index.ts
import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

import { StatusCodes } from "http-status-codes";
import { InvoiceSettingsModel } from "@/features/admin/invoice/schema/invoiceSettingsSchema";
import {
  createInvoiceSettingsSchema,
  updateInvoiceSettingsSchema,
} from "@/features/admin/invoice/validation/invoiceSettingsValidation";

export async function GET(request: NextRequest) {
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

    // Connect to database
    await connectToDatabase();

    // Check if settings exist
    let settings = await InvoiceSettingsModel.findOne();

    // If no settings exist, create with default values
    if (!settings) {
      const defaultSettings = createInvoiceSettingsSchema.parse({});
      settings = await InvoiceSettingsModel.create(defaultSettings);
    }

    return createSuccessResponse(settings.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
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

    // Validate request body
    const settingsData = await validateRequestBody(
      request,
      updateInvoiceSettingsSchema
    );

    // Connect to database
    await connectToDatabase();

    // Check if settings exist
    let settings = await InvoiceSettingsModel.findOne();

    // If no settings exist, create with defaults and merge with provided updates
    if (!settings) {
      const defaultSettings = createInvoiceSettingsSchema.parse({});
      settings = await InvoiceSettingsModel.create({
        ...defaultSettings,
        ...settingsData,
      });
    } else {
      // Update existing settings
      settings = await InvoiceSettingsModel.findOneAndUpdate({}, settingsData, {
        new: true,
        runValidators: true,
      });
    }

    return createSuccessResponse(settings.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}
