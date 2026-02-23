import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { handleApiError } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { getClientInfo, isMobileDevice } from "@/utils/getClientIp";
import {
  validateAdminLogin,
  LoginError,
} from "@/lib/services/admin-login.service";

const loginSchema = z.object({
  email: z.email("Invalid email"),
  password: z.string().min(8, "Password is required"),
});

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await validateRequestBody(request, loginSchema);

    // Extract IP and User Agent using utility function
    const { ip, userAgent } = getClientInfo(request);

    // Check if the device is mobile
    const isMobile = isMobileDevice(request);

    // Call shared login service directly (no self-referential HTTP call)
    const result = await validateAdminLogin({
      email,
      password,
      ip,
      userAgent,
      isMobile,
    });

    const user = result.user;

    // Log user login activity with device and location info (don't await to not block response)
    logUserActivity(request, {
      userId: user._id?.toString() || user.id?.toString(),
      role: user.role,
      actionType: "login",
      entityType: "User",
      entityId: user._id?.toString() || user.id?.toString(),
      description: `Admin ${user.email} logged in successfully`,
      ipAddress: ip,
      userAgent: userAgent,
      metadata: {
        email: user.email,
        name: user.name,
        loginTime: new Date().toISOString(),
        tokenGenerated: true,
        expiresIn: "7d",
        isMobile: isMobile,
      },
    }).catch((err) => console.error("Failed to log user activity:", err));

    return NextResponse.json(
      {
        success: true,
        data: {
          user,
        },
        timestamp: new Date().toISOString(),
      },
      { status: StatusCodes.OK },
    );
  } catch (error) {
    // Convert LoginError to AuthorizationError-style response for backward compat
    if (error instanceof LoginError) {
      return NextResponse.json(
        {
          success: false,
          message: error.message,
          timestamp: new Date().toISOString(),
        },
        { status: StatusCodes.UNAUTHORIZED },
      );
    }
    return handleApiError(error);
  }
}
