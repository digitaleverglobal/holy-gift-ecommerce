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
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

export async function GET() {
  try {
    // const session = await getServerAuthSession();
    // if (!session?.user) throw new AuthorizationError("Unauthorized");

    await connectToDatabase();

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

    // Fetch existing config
    let config = await SMSConfigModel.findOne();

    // If none exists, create default with all provider configs
    if (!config) {
      const defaultConfig = {
        provider: SMSProvider.BULK_SMS_DHAKA,
        enabled: true,
        sendFollowupSMS: false,
        receive_sms_number: "",
        bulkSmsDhakaConfig: { apiKey: "" },
        bulkSmsBdConfig: { apiKey: "", senderId: "" },
        smsInBdConfig: { apiKey: "", senderId: "8809617614969" },
        reveSmsConfig: {
          apiKey: "",
          secretKey: "",
          clientId: "",
          senderId: "",
        },
        smsqConfig: { apiKey: "", clientId: "", senderId: "" },
        customConfig: {
          apiUrl: "",
          httpMethod: "GET",
          parameters: "",
          headers: "",
        },
      };
      config = await SMSConfigModel.create(defaultConfig);
    } else {
      // Ensure all provider configs exist with defaults (for backward compatibility)
      let needsUpdate = false;

      if (!config.bulkSmsDhakaConfig) {
        config.bulkSmsDhakaConfig = { apiKey: "" };
        needsUpdate = true;
      }
      if (!config.bulkSmsBdConfig) {
        config.bulkSmsBdConfig = { apiKey: "", senderId: "" };
        needsUpdate = true;
      }
      if (!config.smsInBdConfig) {
        config.smsInBdConfig = { apiKey: "", senderId: "8809617614969" };
        needsUpdate = true;
      }
      if (!config.reveSmsConfig) {
        config.reveSmsConfig = {
          apiKey: "",
          secretKey: "",
          clientId: "",
          senderId: "",
        };
        needsUpdate = true;
      }
      if (!config.smsqConfig) {
        config.smsqConfig = { apiKey: "", clientId: "", senderId: "" };
        needsUpdate = true;
      }
      if (!config.customConfig) {
        config.customConfig = {
          apiUrl: "",
          httpMethod: "GET",
          parameters: "",
          headers: "",
        };
        needsUpdate = true;
      }

      if (needsUpdate) {
        await config.save();
      }
    }

    return createSuccessResponse(JSON.parse(JSON.stringify(config)));
  } catch (error) {
    console.error("GET /sms-config error:", error);
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return createSuccessResponse([]);
    }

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
