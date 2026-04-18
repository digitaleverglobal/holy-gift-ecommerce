import { NextRequest, NextResponse } from "next/server";
import { StatusCodes } from "http-status-codes";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { CustomerUserModel } from "@/features/customer-user/schema/customerUser.schema";
import { connectToDatabase } from "@/database/db";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await connectToDatabase();

    const customerUser = await CustomerUserModel.findById(id).select(
      "-password"
    );

    if (!customerUser) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Customer not found",
            code: "CUSTOMER_NOT_FOUND",
          },
          timestamp: new Date().toISOString(),
        },
        { status: StatusCodes.NOT_FOUND }
      );
    }
    console.log(customerUser);
    return createSuccessResponse(
      {
        user: customerUser.toJSON(),
      },
      StatusCodes.OK,
      "Profile fetched successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
