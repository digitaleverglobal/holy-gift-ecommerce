import { NextRequest } from "next/server";
import {
  handleApiError,
  createSuccessResponse,
} from "@/lib/errors/error-handler";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { validateRequestBody } from "@/utils/validation";
import { TemplateSelectionModel } from "@/features/admin/theme/schema/templateSelectionSchema";
import {
  createTemplateSelectionSchema,
  updateTemplateSelectionSchema,
} from "@/features/admin/theme/validation/template.validation";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";
import { UAParser } from "ua-parser-js";
import axios from "axios";

export async function GET(request: NextRequest) {
  try {
    // Authenticate user and require admin role
    // const session = await getServerAuthSession();
    // if (!session || !session.user) {
    //   throw new AuthorizationError("Unauthorized");
    // }

    // Connect to database
    await connectToDatabase();

    // Check if template selection exists
    let templateSelection = await TemplateSelectionModel.findOne();

    // If no selection exists, create with default template_number: 1
    if (!templateSelection) {
      const defaultSettings = createTemplateSelectionSchema.parse({
        template_number: "1",
      });
      templateSelection = await TemplateSelectionModel.create(defaultSettings);
    }

    return createSuccessResponse(templateSelection.toJSON());
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Authenticate user and require admin role
    const session = await getServerAuthSession();
    if (!session || !session.user) {
      throw new AuthorizationError("Unauthorized");
    }

    // Validate request body
    const templateData = await validateRequestBody(
      request,
      updateTemplateSelectionSchema
    );

    // Connect to database
    await connectToDatabase();

    // Fetch and update template selection
    let templateSelection = await TemplateSelectionModel.findOne();
    const previousTemplate = templateSelection?.template_number;

    if (!templateSelection) {
      const defaultSettings = createTemplateSelectionSchema.parse({
        template_number: "1",
      });
      templateSelection = await TemplateSelectionModel.create({
        ...defaultSettings,
        ...templateData,
      });
    } else {
      templateSelection = await TemplateSelectionModel.findOneAndUpdate(
        {},
        templateData,
        { new: true, runValidators: true }
      );
    }

    // Parse device info from user-agent
    const userAgent = request.headers.get("user-agent") || "unknown";
    console.log("User-Agent:", userAgent);
    const parser = new UAParser(userAgent);
    console.log("Parsed UA:", parser);
    const deviceResult = parser.getDevice();
    const device_info = {
      type: deviceResult.type || "unknown", // mobile, tablet, desktop, or unknown
      brand: deviceResult.vendor || undefined,
      model: deviceResult.model || undefined,
    };

    // Fetch location info from IP address
    const ip_address =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    console.log("IP Address:", ip_address);
    let location_info: { city?: string; country?: string } = {};
    if (
      ip_address !== "unknown" &&
      ip_address !== "::1" &&
      ip_address !== "127.0.0.1"
    ) {
      try {
        const response = await axios.get(
          `http://ip-api.com/json/${ip_address}`,
          {
            timeout: 5000,
          }
        );
        console.log("Geolocation Response:", response.data);
        if (response.data.status === "success") {
          location_info = {
            city: response.data.city || undefined,
            country: response.data.country || undefined,
          };
        }
      } catch (error) {
        console.error("Failed to fetch location info:", error);
        // Fallback to empty location_info
      }
    } else {
      console.log("Skipping geolocation for non-routable IP:", ip_address);
    }

    // Log the template selection change
    await ActivityLogModel.create({
      user_id: session.user.id,
      role: session.user.role,
      action_type: "update",
      entity_type: "template-selection",
      entity_id: templateSelection._id.toString(),
      description: `${session.user.name} updated template number from ${
        previousTemplate ?? "none"
      } to ${templateData.template_number}`,
      ip_address,
      user_agent: userAgent,
      device_info,
      location_info,
      status: "success",
      metadata: {
        old_value: previousTemplate ?? undefined,
        new_value: templateData.template_number,
      },
    });
    return createSuccessResponse(templateSelection.toJSON());
  } catch (error) {
    console.error("PUT error:", error);
    return handleApiError(error);
  }
}
// export async function PUT(request: NextRequest) {
//   try {
//     // Authenticate user and require admin role
//     const session = await getServerAuthSession();
//     if (!session || !session.user) {
//       throw new AuthorizationError("Unauthorized");
//     }

//     // Validate request body
//     const templateData = await validateRequestBody(
//       request,
//       updateTemplateSelectionSchema
//     );
//     console.log(templateData);

//     // Connect to database
//     await connectToDatabase();

//     // Check if template selection exists
//     let templateSelection = await TemplateSelectionModel.findOne();

//     // If no selection exists, create with provided template_number
//     if (!templateSelection) {
//       const defaultSettings = createTemplateSelectionSchema.parse({
//         template_number: "1",
//       });
//       templateSelection = await TemplateSelectionModel.create({
//         ...defaultSettings,
//         ...templateData,
//       });
//     } else {
//       // Update existing selection
//       templateSelection = await TemplateSelectionModel.findOneAndUpdate(
//         {},
//         templateData,
//         {
//           new: true,
//           runValidators: true,
//         }
//       );
//     }

//     return createSuccessResponse(templateSelection.toJSON());
//   } catch (error) {
//     return handleApiError(error);
//   }
// }
