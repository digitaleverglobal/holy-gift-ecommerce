import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import { StatusCodes } from "http-status-codes";
import mongoose from "mongoose";
import { z } from "zod";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  generateWebhookSecret,
  withoutOAuthTokens,
} from "@/features/admin/deliveryPartners/lib/accountSecrets";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/admin/delivery-partners/[id]/accounts
 * Get all accounts for a delivery partner
 */
export async function GET(request: NextRequest, context: RouteContext) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user || session.user.role === "customer") {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const { id: partnerId } = await context.params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(partnerId)) {
      throw new BadRequestError("Invalid delivery partner ID format");
    }

    await connectToDatabase();

    // Find delivery partner
    const partner = await DeliveryPartnerModel.findById(partnerId).lean();

    if (!partner) {
      throw new BadRequestError("Delivery partner not found");
    }

    // Return accounts array
    return createSuccessResponse({
      accounts: (partner.accounts || []).map(withoutOAuthTokens),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * POST /api/admin/delivery-partners/[id]/accounts
 * Add a new account to a delivery partner
 */
export async function POST(request: NextRequest, context: RouteContext) {
  try {
    // Authenticate user
    const session = await getServerAuthSession();
    if (!session || !session.user || session.user.role === "customer") {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const { id: partnerId } = await context.params;

    // Validate ObjectId format
    if (!mongoose.Types.ObjectId.isValid(partnerId)) {
      throw new BadRequestError("Invalid delivery partner ID format");
    }

    await connectToDatabase();

    // Find delivery partner first to know its type
    const partner = await DeliveryPartnerModel.findById(partnerId);

    if (!partner) {
      throw new BadRequestError("Delivery partner not found");
    }

    // Parse request body
    const body = await request.json();

    // Validate based on partner type
    let validatedData: any;

    switch (partner.name) {
      case "Steadfast Delivery":
        // Validate Steadfast-specific fields
        const steadfastSchema = z.object({
          account_name: z.string().min(1, "Account name is required"),
          account_label: z.string().optional(),
          is_active: z.boolean().default(true),
          api_key: z.string().min(1, "API key is required for Steadfast"),
          secret_key: z.string().min(1, "Secret key is required for Steadfast"),
          auth_token: z.string().trim().optional(),
        });
        validatedData = steadfastSchema.parse(body);
        break;

      case "Redx":
        const redxSchema = z.object({
          account_name: z.string().min(1, "Account name is required"),
          account_label: z.string().optional(),
          is_active: z.boolean().default(true),
          sandbox: z.boolean().default(false),
          access_token: z.string().min(1, "Access token is required for Redx"),
        });
        validatedData = redxSchema.parse(body);
        break;

      case "Pathao":
        const pathaoSchema = z.object({
          account_name: z.string().min(1, "Account name is required"),
          account_label: z.string().optional(),
          is_active: z.boolean().default(true),
          test_store_id: z.string().optional(),
          store_id: z.string().min(1, "Store ID is required for Pathao"),
          client_id: z.string().min(1, "Client ID is required for Pathao"),
          client_secret: z.string().min(1, "Client secret is required for Pathao"),
          username: z.string().min(1, "Username is required for Pathao"),
          password: z.string().min(1, "Password is required for Pathao"),
          sandbox: z.boolean().default(false),
          webhook_integration_secret: z.string().trim().optional(),
        });
        validatedData = pathaoSchema.parse(body);
        break;

      default:
        throw new BadRequestError("Unsupported delivery partner type");
    }

    // Check if account name already exists for this partner
    const accountExists = partner.accounts.some(
      (acc) => acc.account_name === validatedData.account_name
    );

    if (accountExists) {
      throw new BadRequestError(
        "An account with this name already exists for this partner"
      );
    }

    // Add partner_type to the account data
    const newAccount = {
      ...validatedData,
      // Pathao sends this back in X-PATHAO-Signature on every webhook.
      ...(partner.partner_code === "PATHAO"
        ? { webhook_secret: generateWebhookSecret() }
        : {}),
      partner_type: partner.partner_code,
      created_at: new Date(),
      updated_at: new Date(),
    };

    // Add account to the accounts array
    partner.accounts.push(newAccount as any);
    await partner.save();

    // Get the newly added account (last one in array)
    const addedAccount = partner.accounts[partner.accounts.length - 1];

    return createSuccessResponse(
      {
        account: withoutOAuthTokens(
          (addedAccount as unknown as mongoose.Document).toObject(),
        ),
        message: "Account added successfully",
      },
      StatusCodes.CREATED
    );
  } catch (error) {
    return handleApiError(error);
  }
}
