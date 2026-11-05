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
import mongoose from "mongoose";
import { z } from "zod";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  generateWebhookSecret,
  withoutOAuthTokens,
} from "@/features/admin/deliveryPartners/lib/accountSecrets";

interface RouteContext {
  params: Promise<{ id: string; subId: string }>;
}

/**
 * GET /api/admin/delivery-partners/[id]/accounts/[subId]
 * Get a specific account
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

    const { id: partnerId, subId: accountId } = await context.params;

    // Validate ObjectId formats
    if (!mongoose.Types.ObjectId.isValid(partnerId)) {
      throw new BadRequestError("Invalid delivery partner ID format");
    }
    if (!mongoose.Types.ObjectId.isValid(accountId)) {
      throw new BadRequestError("Invalid account ID format");
    }

    await connectToDatabase();

    // Find delivery partner
    const partner = await DeliveryPartnerModel.findById(partnerId);

    if (!partner) {
      throw new BadRequestError("Delivery partner not found");
    }

    // Find the specific account
    // @ts-expect-error - Mongoose subdocument arrays have .id() method but TS doesn't recognize it
    const account = partner.accounts.id(accountId);

    if (!account) {
      throw new BadRequestError("Account not found");
    }

    return createSuccessResponse(withoutOAuthTokens(account.toObject()));
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * PUT /api/admin/delivery-partners/[id]/accounts/[subId]
 * Update a specific account
 */
export async function PUT(request: NextRequest, context: RouteContext) {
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

    const { id: partnerId, subId: accountId } = await context.params;

    // Validate ObjectId formats
    if (!mongoose.Types.ObjectId.isValid(partnerId)) {
      throw new BadRequestError("Invalid delivery partner ID format");
    }
    if (!mongoose.Types.ObjectId.isValid(accountId)) {
      throw new BadRequestError("Invalid account ID format");
    }

    await connectToDatabase();

    // Find delivery partner first to know its type
    const partner = await DeliveryPartnerModel.findById(partnerId);

    if (!partner) {
      throw new BadRequestError("Delivery partner not found");
    }

    // Find the specific account
    // @ts-expect-error - Mongoose subdocument arrays have .id() method but TS doesn't recognize it
    const account = partner.accounts.id(accountId);

    if (!account) {
      throw new BadRequestError("Account not found");
    }

    // Parse request body
    const body = await request.json();

    // Validate based on partner type
    let validatedData: any;

    switch (partner.name) {
      case "Steadfast Delivery":
        // Validate Steadfast-specific fields (all optional for update)
        const steadfastSchema = z.object({
          account_name: z.string().min(1).optional(),
          account_label: z.string().optional(),
          is_active: z.boolean().optional(),
          api_key: z.string().min(1).optional(),
          secret_key: z.string().min(1).optional(),
          // "" clears the token (turns the webhook check off)
          auth_token: z.string().trim().optional(),
        });
        validatedData = steadfastSchema.parse(body);
        break;

      case "Redx":
        const redxSchema = z.object({
          account_name: z.string().min(1).optional(),
          account_label: z.string().optional(),
          is_active: z.boolean().optional(),
          sandbox: z.boolean().optional(),
          access_token: z.string().min(1).optional(),
        });
        validatedData = redxSchema.parse(body);
        break;

      case "Pathao":
        const pathaoSchema = z.object({
          account_name: z.string().min(1).optional(),
          account_label: z.string().optional(),
          is_active: z.boolean().optional(),
          test_store_id: z.string().optional(),
          store_id: z.string().min(1).optional(),
          client_id: z.string().min(1).optional(),
          client_secret: z.string().min(1).optional(),
          username: z.string().min(1).optional(),
          password: z.string().min(1).optional(),
          sandbox: z.boolean().optional(),
          webhook_integration_secret: z.string().trim().optional(),
        });
        validatedData = pathaoSchema.parse(body);
        break;

      default:
        throw new BadRequestError("Unsupported delivery partner type");
    }

    // Check if account name is being changed and if it conflicts
    if (validatedData.account_name && validatedData.account_name !== account.account_name) {
      const accountExists = partner.accounts.some(
        (acc) => acc._id.toString() !== accountId && acc.account_name === validatedData.account_name
      );

      if (accountExists) {
        throw new BadRequestError(
          "An account with this name already exists for this partner"
        );
      }
    }

    // New Pathao credentials or environment invalidate the cached token.
    const pathaoCredentialsChanged =
      partner.partner_code === "PATHAO" &&
      (["client_id", "client_secret", "username", "password", "sandbox"] as const).some(
        (key) => key in validatedData && validatedData[key] !== account[key],
      );

    // Update account fields
    Object.assign(account, validatedData, { updated_at: new Date() });
    if (pathaoCredentialsChanged) {
      account.oauth_access_token = undefined;
      account.oauth_refresh_token = undefined;
      account.oauth_token_expires_at = undefined;
    }
    // Pathao accounts created before webhooks existed get a secret on save.
    if (partner.partner_code === "PATHAO" && !account.webhook_secret) {
      account.webhook_secret = generateWebhookSecret();
    }
    await partner.save();

    return createSuccessResponse({
      account: withoutOAuthTokens(account.toObject()),
      message: "Account updated successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}

/**
 * DELETE /api/admin/delivery-partners/[id]/accounts/[subId]
 * Delete a specific account
 */
export async function DELETE(request: NextRequest, context: RouteContext) {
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

    const { id: partnerId, subId: accountId } = await context.params;

    // Validate ObjectId formats
    if (!mongoose.Types.ObjectId.isValid(partnerId)) {
      throw new BadRequestError("Invalid delivery partner ID format");
    }
    if (!mongoose.Types.ObjectId.isValid(accountId)) {
      throw new BadRequestError("Invalid account ID format");
    }

    await connectToDatabase();

    // Find delivery partner
    const partner = await DeliveryPartnerModel.findById(partnerId);

    if (!partner) {
      throw new BadRequestError("Delivery partner not found");
    }

    // Find and remove the account
    // @ts-expect-error - Mongoose subdocument arrays have .id() method but TS doesn't recognize it
    const account = partner.accounts.id(accountId);

    if (!account) {
      throw new BadRequestError("Account not found");
    }

    account.deleteOne();
    await partner.save();

    return createSuccessResponse({
      message: "Account deleted successfully",
    });
  } catch (error) {
    return handleApiError(error);
  }
}
