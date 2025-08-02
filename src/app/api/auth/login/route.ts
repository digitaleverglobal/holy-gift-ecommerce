import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import jwt from "jsonwebtoken";
import { StatusCodes } from "http-status-codes";

import { handleApiError } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { env } from "@/config";

const loginSchema = z.object({
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password is required"),
});

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await validateRequestBody(request, loginSchema);

    const admin = await AdminModel.findOne({ email }).select("+password");
    if (!admin || !(await admin.comparePassword(password))) {
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: StatusCodes.UNAUTHORIZED }
      );
    }

    const token = jwt.sign(
      { _id: admin._id, email: admin.email, role: admin.role },
      env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    // admin.lastLogin = new Date();
    // await admin.save();

    const response = NextResponse.json(
      {
        message: "Login successful",
        user: admin.toJSON(),
      },
      { status: StatusCodes.OK }
    );

    response.cookies.set("token", token, {
      httpOnly: true,
      secure: false, // 🔥 force off for Postman/local testing
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
      sameSite: "lax",
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
