import { getCustomerHistory } from "@/features/admin/customers/server/getCustomerHistory";
import { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";

export async function GET(request: NextRequest) {
  try {
    if (!(await getServerAuthSession())?.user)
      throw new AuthorizationError("Unauthorized");
    await connectToDatabase();
    return createSuccessResponse(
      await getCustomerHistory(request.nextUrl.searchParams),
    );
  } catch (error) {
    return handleApiError(error);
  }
}
