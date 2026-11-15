import {
  emptyCustomerHistory,
  getCustomerHistory,
} from "@/features/admin/customers/server/getCustomerHistory";
import { NextRequest } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function GET(request: NextRequest) {
  try {
    if (!(await getServerAuthSession())?.user)
      throw new AuthorizationError("Unauthorized");
    if (!(await hasPermission(PERMISSIONS.CUSTOMER.VIEW)))
      throw new AuthorizationError();
    if (await isSafeModeActive())
      return createSuccessResponse(emptyCustomerHistory());
    return createSuccessResponse(
      await getCustomerHistory(request.nextUrl.searchParams),
    );
  } catch (error) {
    return handleApiError(error);
  }
}
