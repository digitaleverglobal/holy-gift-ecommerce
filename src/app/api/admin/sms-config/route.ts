import type { NextRequest } from "next/server";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError, NotFoundError } from "@/lib/errors/custom-errors";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import SMSConfigModel from "@/features/admin/sms/schema/smsConfigSchema";
import { SMSProvider } from "@/features/admin/sms/types/smsConfig.types";
import { updateSMSConfigSchema } from "@/features/admin/sms/validations/smsConfig.validation";

export async function GET() {
  try {
    // const session = await getServerAuthSession();
    // if (!session?.user) throw new AuthorizationError("Unauthorized");

    await connectToDatabase();

    // Fetch existing config
    let config = await SMSConfigModel.findOne();
    console.log(config);
    // If none exists, create default
    if (!config) {
      const defaultConfig = {
        provider: SMSProvider.BULK_SMS_DHAKA,
        enabled: true,
        apiKey: "",
        sendFollowupSMS: false,
        receive_sms_number: "",
        senderId: "",
        apiUrl: "",
        httpMethod: "GET",
        parameters: "",
        headers: "",
        clientId: "",
      };
      config = await SMSConfigModel.create(defaultConfig);
    }
    console.log(config);
    return createSuccessResponse(JSON.parse(JSON.stringify(config)));
    // return createSuccessResponse(config.toJSON());
  } catch (error) {
    console.error("GET /sms-config error:", error);
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    await connectToDatabase();

    // Validate request body
    const updateData = await validateRequestBody(
      request,
      updateSMSConfigSchema
    );

    // Fetch existing config
    const config = await SMSConfigModel.findOne();
    if (!config) throw new NotFoundError("SMS config not found");

    // If enabling this config, disable all others manually
    if (updateData.enabled) {
      await SMSConfigModel.updateMany(
        { _id: { $ne: config._id } },
        { $set: { enabled: false } }
      );
    }

    Object.assign(config, updateData);
    await config.save();

    return createSuccessResponse(config.toJSON());
  } catch (error) {
    console.error("PUT /sms-config error:", error);
    return handleApiError(error);
  }
}
