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
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { publicAccountFields } from "@/features/admin/deliveryPartners/lib/accountSecrets";

interface RouteContext {
  params: Promise<{ partnerCode: string }>;
}

const VALID_PARTNER_CODES = ["STEADFAST", "REDX", "PATHAO"];

/**
 * GET /api/admin/delivery-partners/active/[partnerCode]
 * Get all active accounts for a specific delivery partner code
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

    const { partnerCode } = await context.params;

    // Validate partner code
    const upperCaseCode = partnerCode.toUpperCase();
    if (!VALID_PARTNER_CODES.includes(upperCaseCode)) {
      throw new BadRequestError("Invalid partner code");
    }

    await connectToDatabase();

    // Find the delivery partner with the given code
    const partner = await DeliveryPartnerModel.getActiveAccountsByPartnerCode(upperCaseCode);

    if (!partner) {
      return createSuccessResponse({
        accounts: [],
        message: "No delivery partner found with this code",
      });
    }

    // Filter only active accounts. Order pages only need to pick an account,
    // so no credentials or secrets are sent to the browser.
    const activeAccounts = partner.accounts
      .filter((acc) => acc.is_active)
      .map(publicAccountFields);

    return createSuccessResponse({
      partner_id: partner._id.toString(),
      partner_name: partner.name,
      partner_code: partner.partner_code,
      accounts: activeAccounts,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
