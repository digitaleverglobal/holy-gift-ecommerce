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

// Zod schema for block status update validation
const updateBlockStatusSchema = z.object({
  status: z.enum([
    "none",
    "auto_blocked",
    "manually_blocked",
    "permanent",
    "whitelisted",
  ]),
  reason: z.string().min(1, "Reason is required").max(500, "Reason too long"),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await permissionGate([PERMISSIONS.ORDER.BLOCK_CUSTOMER_VIEW, PERMISSIONS.ORDER.WHITE_LIST_CUSTOMER_VIEW]);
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

    const { status, reason } = await validateRequestBody(
      request,
      updateBlockStatusSchema
    );
    await connectToDatabase();
    const { id } = await params;
    const existingCustomer = await CustomerModel.findById(id);
    if (!existingCustomer) {
      throw new BadRequestError("Customer not found");
    }
    // Enhanced status transition logic with unblock_at
    let updateData: any = {
      "block_info.status": status,
      "block_info.reason": reason,
      "block_info.blocked_at": status === "none" ? null : new Date(),
    };

    // Handle unblock_at based on status
    switch (status) {
      case "none":
        updateData.status = "active";
        updateData["block_info.unblock_at"] = new Date(); // Clear unblock_at
        break;
      case "whitelisted":
        updateData.status = "active";
        updateData["block_info.unblock_at"] = null; // Whitelisted never gets auto-blocked
        break;
      case "auto_blocked":
        updateData.status = "blocked";
        // Set unblock_at to 10 hours from now for auto-blocked
        updateData["block_info.unblock_at"] = new Date(
          Date.now() + 1 * 60 * 60 * 1000
        );
        break;
      case "manually_blocked":
        updateData.status = "blocked";
        updateData["block_info.unblock_at"] = null; // Manual blocks don't auto-unblock
        break;
      case "permanent":
        updateData.status = "blocked";
        updateData["block_info.unblock_at"] = null; // Permanent blocks never auto-unblock
        break;
    }
    const customer = await CustomerModel.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    return createSuccessResponse(customer?.toJSON(), StatusCodes.OK);
  } catch (error) {
    console.log("Error: ", error);
    return handleApiError(error);
  }
}
