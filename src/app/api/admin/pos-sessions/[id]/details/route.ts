import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { POSSessionModel } from "@/features/admin/pos/schema/posSchema";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Authenticate user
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

    const { id } = await params;

    // Fetch session with populated fields
    const posSession = await POSSessionModel.findById(id)
      .populate({ path: "opened_by", model: AdminModel, select: "name email" })
      .populate({ path: "closed_by", model: AdminModel, select: "name email" })
      .lean();

    if (!posSession) {
      throw new NotFoundError("POS session not found");
    }

    return createSuccessResponse(posSession);
  } catch (error) {
    return handleApiError(error);
  }
}
