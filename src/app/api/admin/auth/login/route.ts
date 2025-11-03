import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";

import { handleApiError } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { env } from "@/config";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { AdminLoginLogModel } from "@/features/admin/admins/schema/loginInfo.schema";
import { connectToDatabase } from "@/database/db";
import { logUserActivity } from "@/lib/activity-log/activity-log-fun";
import { OfficeIpModel } from "@/features/admin/ip-mobile-blocked/schema/officeIpModel";

const loginSchema = z.object({
  email: z.email("Invalid email"),
  password: z.string().min(8, "Password is required"),
});

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await validateRequestBody(request, loginSchema);
    await connectToDatabase();

    // Extract IP and User Agent
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      request.headers.get("x-real-ip")?.trim() ||
      request.headers.get("cf-connecting-ip")?.trim() || // Cloudflare
      request.headers.get("true-client-ip")?.trim() || // Cloudflare Enterprise
      request.headers.get("x-client-ip")?.trim() ||
      "unknown";

    console.log("All headers:", Object.fromEntries(request.headers.entries()));
    console.log("IP from login: ", ip);
    // return
    // Get all active office IPs
    const activeOfficeIps = await OfficeIpModel.find({
      is_active: true,
    }).lean();
    if (activeOfficeIps.length > 0) {
      // Check if current IP is in the whitelist
      const isIpWhitelisted = activeOfficeIps.some(
        (entry) => entry.ip_address === ip
      );

      if (!isIpWhitelisted) {
        throw new AuthorizationError(
          "Access denied from this IP address. Please contact the administrator."
        );
      }
    }

    const admin = await AdminModel.findOne({ email }).select("+password");
    if (!admin || !(await admin.comparePassword(password))) {
      // return NextResponse.json(
      //   { message: "Invalid email or password" },
      //   { status: StatusCodes.UNAUTHORIZED }
      // );
      throw new AuthorizationError("Invalid email or password");
    }

    // const token = jwt.sign(
    //   { _id: admin._id, email: admin.email, role: admin.role },
    //   env.JWT_SECRET,
    //   { expiresIn: "7d" }
    // );

    const userAgent = request.headers.get("user-agent") || "unknown";

    // Update last login timestamp using updateOne to avoid re-hashing password
    await AdminModel.updateOne(
      { _id: admin._id },
      { $set: { lastLogin: new Date() } }
    );

    // Create admin login log entry (don't await to not block response)
    AdminLoginLogModel.create({
      adminId: admin._id,
      email: admin.email,
      ip,
      userAgent,
    }).catch((err) => console.error("Failed to create login log:", err));

    // Log user login activity with device and location info (don't await to not block response)
    logUserActivity(request, {
      userId: admin._id.toString(),
      role: admin.role,
      actionType: "login",
      entityType: "User",
      entityId: admin._id.toString(),
      description: `Admin ${admin.email} logged in successfully`,
      ipAddress: ip,
      userAgent: userAgent,
      metadata: {
        email: admin.email,
        name: admin.name,
        loginTime: new Date().toISOString(),
        tokenGenerated: true,
        expiresIn: "7d",
      },
    }).catch((err) => console.error("Failed to log user activity:", err));

    const response = NextResponse.json(
      {
        success: true,
        data: {
          user: admin.toJSON(),
        },
        timestamp: new Date().toISOString(),
      },
      { status: StatusCodes.OK }
    );

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
