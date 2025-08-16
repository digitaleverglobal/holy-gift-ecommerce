import type { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody, validateSearchParams } from "@/utils/validation";
import { paginationSchema } from "@/features/admin/role/validation/role.validation";
import { StatusCodes } from "http-status-codes";
import { SMTPValidation } from "@/features/admin/smtp/validation/smtp.validation";
import SMTPConfigModel from "@/features/admin/smtp/schema/smtp.schema";
import { revalidatePath } from "next/cache";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Connect to database
    await connectToDatabase();

    // Validate query parameters
    const searchParams = new URL(request.url).searchParams;
    const { page, limit, sort, order } = validateSearchParams(
      searchParams,
      paginationSchema
    );

    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Build sort object
    const sortObj: Record<string, 1 | -1> = sort
      ? { [sort]: order === "asc" ? 1 : -1 }
      : { created_at: -1 };

    // Fetch roles with populated permissions and pagination
    const [roles, total] = await Promise.all([
      SMTPConfigModel.find({})
        .populate("created_by")
        .sort(sortObj)
        .skip(skip)
        .limit(limit)
        .lean(),
      SMTPConfigModel.countDocuments(),
    ]);

    const response = {
      roles,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    return createSuccessResponse(response);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const smtpData = await validateRequestBody(
      request,
      SMTPValidation.createSMTPConfigSchema
    );

    // Connect to database
    await connectToDatabase();

    // Create role using Mongoose model
    const newSMTP = new SMTPConfigModel(smtpData);
    await newSMTP.save();
    revalidatePath("/admin/smtp");

    return createSuccessResponse(newSMTP.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
