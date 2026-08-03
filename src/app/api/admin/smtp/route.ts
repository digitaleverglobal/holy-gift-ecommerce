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
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin or superadmin role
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

    // Fetch only active SMTP config
    const activeSmtpConfig = await SMTPConfigModel.findOne({ is_active: true })
      .populate("created_by")
      .lean();

    const response = {
      data: {
        activeConfig: activeSmtpConfig,
        roles: activeSmtpConfig ? [activeSmtpConfig] : [], // Keep 'roles' for backward compatibility
      },
      pagination: {
        page: 1,
        limit: 1,
        total: activeSmtpConfig ? 1 : 0,
        totalPages: activeSmtpConfig ? 1 : 0,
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

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Get request body
    const body = await request.json();

    // Transform frontend field names to match validation schema
    const transformedData = {
      host: body.host,
      port: body.port,
      secure: body.secure,
      auth: body.auth,
      fromName: body.fromName || body.from_name,
      fromEmail: body.fromEmail || body.from_email,
      replyTo: body.replyTo || body.reply_to,
      isActive: body.isActive !== undefined ? body.isActive : body.is_active,
      createdBy: session.user._id,
    };

    // Validate request body
    const smtpData =
      SMTPValidation.createSMTPConfigSchema.parse(transformedData);

    // Connect to database
    await connectToDatabase();

    // Check if there's already an active config and deactivate it if this one is active
    if (smtpData.isActive) {
      await SMTPConfigModel.updateMany({}, { is_active: false });
    }

    // Transform back to database field names
    const dbData = {
      host: smtpData.host,
      port: smtpData.port,
      secure: smtpData.secure,
      auth: smtpData.auth,
      from_name: smtpData.fromName,
      from_email: smtpData.fromEmail,
      reply_to: smtpData.replyTo,
      is_active: smtpData.isActive,
      created_by: smtpData.createdBy,
    };

    // Create SMTP config using Mongoose model
    const newSMTP = new SMTPConfigModel(dbData);
    await newSMTP.save();
    revalidatePath("/admin/settings/email");

    return createSuccessResponse(newSMTP.toJSON(), StatusCodes.CREATED);
  } catch (error) {
    return handleApiError(error);
  }
}
