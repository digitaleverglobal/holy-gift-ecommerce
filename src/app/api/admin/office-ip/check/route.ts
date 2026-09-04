import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { connectToDatabase } from "@/database/db";
import { OfficeIpModel } from "@/features/admin/ip-mobile-blocked/schema/officeIpModel";
import { StatusCodes } from "http-status-codes";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const { searchParams } = new URL(request.url);
    const ipAddress = searchParams.get("ip");

    if (!ipAddress) {
      return createSuccessResponse(
        {
          allowed: true,
          hasWhitelist: false,
          reason: "No IP address provided",
        },
        StatusCodes.OK
      );
    }

    await connectToDatabase();

    // Get all active office IPs
    const activeOfficeIps = await OfficeIpModel.find({
      is_active: true,
    }).lean();

    // If no office IPs are configured, allow access from anywhere
    if (activeOfficeIps.length === 0) {
      return createSuccessResponse({
        allowed: true,
        hasWhitelist: false,
        reason: "No office IP whitelist configured",
      });
    }

    // Check if current IP is in the whitelist
    const isIpWhitelisted = activeOfficeIps.some(
      (entry) => entry.ip_address === ipAddress
    );

    if (isIpWhitelisted) {
      return createSuccessResponse({
        allowed: true,
        hasWhitelist: true,
        reason: "IP address is whitelisted",
      });
    }

    return createSuccessResponse({
      allowed: false,
      hasWhitelist: true,
      reason: "IP address not in office whitelist",
    });
  } catch (error) {
    console.error("Error checking office IP access:", error);

    // On error, allow access to prevent locking out admins
    return createSuccessResponse({
      allowed: true,
      hasWhitelist: false,
      reason: "Error checking whitelist, allowing access",
    });
  }
}
