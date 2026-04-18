import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { handleApiError } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { CustomerUserModel } from "@/features/customer-user/schema/customerUser.schema";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { getClientInfo } from "@/utils/getClientIp";

const loginSchema = z.object({
  phoneOrEmail: z.string().min(1, "Phone or email is required"),
  password: z.string().min(1, "Password is required"),
});

export async function POST(request: NextRequest) {
  try {
    const { phoneOrEmail, password } = await validateRequestBody(
      request,
      loginSchema
    );
    await connectToDatabase();

    // Extract IP and User Agent using utility function
    const { ip, userAgent } = getClientInfo(request);

    // Determine if input is phone or email
    const isEmail = /^[\w.-]+@[\w.-]+\.\w+$/.test(phoneOrEmail);
    const isPhone = /^01[3-9]\d{8}$/.test(phoneOrEmail.replace(/\D/g, ""));

    if (!isEmail && !isPhone) {
      throw new AuthorizationError(
        "Please enter a valid phone number or email address"
      );
    }

    // Build query - search by phone or email
    const query: any = {};
    if (isEmail) {
      query.email = phoneOrEmail.toLowerCase();
    } else {
      // Clean phone number (remove any non-digits)
      query.phone = phoneOrEmail.replace(/\D/g, "");
    }

    // Find user with password field included
    const customerUser = await CustomerUserModel.findOne(query).select(
      "+password"
    );

    if (!customerUser) {
      throw new AuthorizationError("Invalid phone/email or password");
    }

    // Verify password
    const isPasswordValid = await customerUser.comparePassword(password);

    if (!isPasswordValid) {
      throw new AuthorizationError("Invalid phone/email or password");
    }

    // Check if customer account is active
    if (customerUser.status !== "active") {
      throw new AuthorizationError(
        `Your account is ${customerUser.status}. Please contact support for assistance.`
      );
    }

    // Update last login timestamp using updateOne to avoid re-hashing password
    await CustomerUserModel.updateOne(
      { _id: customerUser._id },
      { $set: { lastLogin: new Date() } }
    );

    // Return user data (password will be excluded by schema transform)
    return NextResponse.json(
      {
        success: true,
        data: {
          user: customerUser.toJSON(),
        },
        message: "Login successful",
        timestamp: new Date().toISOString(),
      },
      { status: StatusCodes.OK }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
