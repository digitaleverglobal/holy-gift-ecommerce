import type { NextRequest } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/database/db";
import { generateWebhookSecret } from "@/features/admin/deliveryPartners/lib/accountSecrets";
import { DeliveryPartnerModel } from "@/features/admin/deliveryPartners/schema/deliveryPartners.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, BadRequestError } from "@/lib/errors/custom-errors";
import { createSuccessResponse, handleApiError } from "@/lib/errors/error-handler";

interface RouteContext {
  params: Promise<{ id: string; subId: string }>;
}

/**
 * POST /api/admin/delivery-partners/[id]/accounts/[subId]/webhook-secret
 * Generates a new webhook secret for a Pathao account. Pathao must be given
 * the new value; webhooks signed with the old one are rejected from now on.
 */
export async function POST(_request: NextRequest, context: RouteContext) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user || session.user.role === "customer") {
      throw new AuthorizationError("Unauthorized");
    }

    const { id: partnerId, subId: accountId } = await context.params;
    if (!mongoose.Types.ObjectId.isValid(partnerId) || !mongoose.Types.ObjectId.isValid(accountId)) {
      throw new BadRequestError("Invalid delivery partner or account ID");
    }

    await connectToDatabase();
    const webhookSecret = generateWebhookSecret();
    const result = await DeliveryPartnerModel.updateOne(
      { _id: partnerId, partner_code: "PATHAO", "accounts._id": accountId },
      {
        $set: {
          "accounts.$.webhook_secret": webhookSecret,
          "accounts.$.updated_at": new Date(),
        },
      },
    );
    if (result.matchedCount === 0) {
      throw new BadRequestError("Pathao account not found");
    }

    return createSuccessResponse({ webhook_secret: webhookSecret });
  } catch (error) {
    return handleApiError(error);
  }
}
