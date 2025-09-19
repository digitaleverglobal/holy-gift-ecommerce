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

const loginSchema = z.object({
  email: z.email("Invalid email"),
  password: z.string().min(8, "Password is required"),
});

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await validateRequestBody(request, loginSchema);
    await connectToDatabase();
    const admin = await AdminModel.findOne({ email }).select("+password");
    if (!admin || !(await admin.comparePassword(password))) {
      // return NextResponse.json(
      //   { message: "Invalid email or password" },
      //   { status: StatusCodes.UNAUTHORIZED }
      // );
      throw new AuthorizationError("Invalid email or password");
    }

    const token = jwt.sign(
      { _id: admin._id, email: admin.email, role: admin.role },
      env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // admin.lastLogin = new Date();
    // await admin.save();
    // ✅ Extract IP and User Agent
    // const ip =
    //   request.headers.get("x-forwarded-for") ||
    //   request.headers.get("x-real-ip") ||
    //   "Unknown IP";
    // const userAgent = request.headers.get("user-agent") || "Unknown";

    // await AdminLoginLogModel.create({
    //   adminId: admin._id,
    //   email: admin.email,
    //   ip,
    //   userAgent,
    // });

    // // 🔹 Log user login activity
    // await logUserActivity(request, {
    //   userId: admin._id,
    //   role: admin.role,
    //   actionType: "login",
    //   entityType: "user-session",
    //   entityId: admin._id,
    //   description: `User logged in successfully`,
    //   ipAddress:
    //     request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    //     request.headers.get("x-real-ip") ||
    //     "unknown",
    //   userAgent: request.headers.get("user-agent") || "unknown",
    //   metadata: {
    //     email: admin.email,
    //     loginTime: new Date().toISOString(),
    //     tokenGenerated: true,
    //   },
    // });

    // const response = NextResponse.json(
    //   {
    //     success: true,
    //     data: {
    //       token,
    //       user: admin.toJSON(),
    //     },
    //     timestamp: new Date().toISOString(),
    //   },
    //   { status: StatusCodes.OK }
    // );

    // response.cookies.set("token", token, {
    //   httpOnly: true,
    //   secure: false, // 🔥 force off for Postman/local testing
    //   maxAge: 7 * 24 * 60 * 60,
    //   path: "/",
    //   sameSite: "lax",
    // });

    // return response;
    return NextResponse.json(
      {
        success: true,
        data: { token, user: admin.toJSON() },
        timestamp: new Date().toISOString(),
      },
      { status: StatusCodes.OK }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
