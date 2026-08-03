import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { EmployeeRequestModel } from "@/features/admin/employee-requests/schema/employee-request.schema";
import mongoose from "mongoose";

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

    // Connect to database
    await connectToDatabase();

    const requestId = (await params).id;

    // Validate ObjectId
    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      throw new NotFoundError("Invalid request ID");
    }

    // Find request
    const employeeRequest = await EmployeeRequestModel.findById(requestId).lean();

    if (!employeeRequest) {
      throw new NotFoundError("Employee request not found");
    }

    return createSuccessResponse(employeeRequest);
  } catch (error) {
    return handleApiError(error);
  }
}
