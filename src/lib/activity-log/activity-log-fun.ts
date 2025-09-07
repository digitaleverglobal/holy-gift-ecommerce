import { UAParser } from "ua-parser-js";
import axios from "axios";
import { ActivityLogModel } from "@/features/admin/activityLog/schema/activityLogSchema";

interface DeviceInfo {
  type: string;
  brand?: string;
  model?: string;
}

interface LocationInfo {
  city?: string;
  country?: string;
}

interface ActivityLogData {
  userId: string;
  role: string;
  actionType: string;
  entityType: string;
  entityId: string;
  description: string;
  ipAddress: string;
  userAgent: string;
  metadata?: Record<string, any>;
}

/**
 * Logs user activity with device and location information.
 * @param request - The incoming request object containing headers.
 * @param logData - The activity log data (user ID, role, action type, etc.).
 * @returns Promise<void>
 */
async function logUserActivity(
  request: Request,
  logData: ActivityLogData
): Promise<void> {
  // Parse device info from user-agent
  const userAgent = request.headers.get("user-agent") || "unknown";
  const parser = new UAParser(userAgent);
  const deviceResult = parser.getDevice();
  const deviceInfo: DeviceInfo = {
    type: deviceResult.type || "unknown",
    brand: deviceResult.vendor,
    model: deviceResult.model,
  };

  // Fetch location info from IP address
  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  let locationInfo: LocationInfo = {};

  if (
    ipAddress !== "unknown" &&
    ipAddress !== "::1" &&
    ipAddress !== "127.0.0.1"
  ) {
    try {
      const response = await axios.get(`http://ip-api.com/json/${ipAddress}`, {
        timeout: 5000,
      });

      if (response.data.status === "success") {
        locationInfo = {
          city: response.data.city,
          country: response.data.country,
        };
      }
    } catch (error) {
      console.error("Failed to fetch location info:", error);
    }
  } else {
    console.log("Skipping geolocation for non-routable IP:", ipAddress);
  }

  // Create activity log entry
  await ActivityLogModel.create({
    user_id: logData.userId,
    role: logData.role,
    action_type: logData.actionType,
    entity_type: logData.entityType,
    entity_id: logData.entityId,
    description: logData.description,
    ip_address: logData.ipAddress,
    user_agent: logData.userAgent,
    device_info: deviceInfo,
    location_info: locationInfo,
    status: "success",
    metadata: logData.metadata,
  });
}

export { logUserActivity };
