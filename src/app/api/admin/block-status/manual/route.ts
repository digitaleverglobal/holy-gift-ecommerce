import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { permissionGate } from "@/lib/permissions/server";
import { NextRequest } from "next/server";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import { StatusCodes } from "http-status-codes";
import { z } from "zod";
import {
  AuthorizationError,
  BadRequestError,
} from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

// Helper function to normalize phone numbers
function normalizePhone(phone: string): string {
  // Remove all non-digit characters
  let normalized = phone.replace(/\D/g, "");

  // If starts with 880, keep as is
  // If starts with 0, replace with 880
  if (normalized.startsWith("0")) {
    normalized = "880" + normalized.substring(1);
  }

  return normalized;
}

// Zod schema for manual block validation
const manualBlockSchema = z.object({
  phone_number: z.string().optional().nullable(),
  ip_address: z.string().optional().nullable(),
  reason: z.string().optional().nullable(),
  is_permanent: z.boolean().default(false),
});

export async function POST(request: NextRequest) {
  const denied = await permissionGate([PERMISSIONS.ORDER.BLOCK_CUSTOMER_VIEW]);
  if (denied) return denied;

  try {
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    const { phone_number, ip_address, reason, is_permanent } =
      await validateRequestBody(request, manualBlockSchema);

    // Validate at least one criterion is provided
    if (!phone_number && !ip_address) {
      throw new BadRequestError(
        "At least one blocking criterion (phone or IP address) must be provided"
      );
    }

    await connectToDatabase();

    // Build query to find matching customers
    const conditions: any[] = [];

    if (phone_number) {
      // Normalize the phone number and search for both formats
      const normalizedPhone = normalizePhone(phone_number);
      const phoneVariations = [
        phone_number,
        normalizedPhone,
        "+" + normalizedPhone,
        "0" + normalizedPhone.substring(3), // Convert 880XXXXXXXXX to 0XXXXXXXXX
      ];

      conditions.push({ phone: { $in: phoneVariations } });
    }

    if (ip_address) {
      conditions.push({ "block_info.ip_address": ip_address });
    }

    // Find all customers matching any of the criteria
    const matchingCustomers = await CustomerModel.find({
      $or: conditions,
    });

    // If no existing customer found, create a new blocked customer record
    if (matchingCustomers.length === 0) {
      // For phone number, create a new customer
      if (phone_number) {
        const blockStatus = is_permanent ? "permanent" : "manually_blocked";
        const unblockAt = is_permanent
          ? null
          : new Date(Date.now() + 10 * 60 * 60 * 1000);

        const newCustomer = await CustomerModel.create({
          phone: phone_number,
          status: "blocked",
          block_info: {
            status: blockStatus,
            reason: reason || "Manually blocked by admin",
            phone_number,
            ip_address: ip_address || undefined,
            blocked_at: new Date(),
            unblock_at: unblockAt,
          },
        });

        return createSuccessResponse(
          {
            customer: newCustomer.toJSON(),
            message: `Customer with phone ${phone_number} has been blocked`,
          },
          StatusCodes.CREATED
        );
      } else {
        throw new BadRequestError(
          "No customer found with the provided criteria. Phone number is required to create a new blocked customer."
        );
      }
    }

    // Update all matching customers
    const blockStatus = is_permanent ? "permanent" : "manually_blocked";
    const unblockAt = is_permanent
      ? null
      : new Date(Date.now() + 10 * 60 * 60 * 1000);

    const updateData: any = {
      status: "blocked",
      "block_info.status": blockStatus,
      "block_info.reason": reason || "Manually blocked by admin",
      "block_info.blocked_at": new Date(),
      "block_info.unblock_at": unblockAt,
    };

    if (phone_number) {
      updateData["block_info.phone_number"] = phone_number;
    }
    if (ip_address) {
      updateData["block_info.ip_address"] = ip_address;
    }

    await CustomerModel.updateMany(
      { _id: { $in: matchingCustomers.map((c) => c._id) } },
      { $set: updateData }
    );

    const blockedCount = matchingCustomers.length;
    const customerNames = matchingCustomers
      .map((c) => c.name || c.phone)
      .slice(0, 3)
      .join(", ");

    return createSuccessResponse(
      {
        blocked_count: blockedCount,
        customers: matchingCustomers.map((c) => c.toJSON()),
        message: `${blockedCount} customer(s) blocked: ${customerNames}${
          blockedCount > 3 ? "..." : ""
        }`,
      },
      StatusCodes.OK
    );
  } catch (error) {
    console.error("Manual block error:", error);
    return handleApiError(error);
  }
}
