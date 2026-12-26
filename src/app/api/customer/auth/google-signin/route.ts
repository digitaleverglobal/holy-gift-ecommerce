import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { handleApiError } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { CustomerUserModel } from "@/features/customer-user/schema/customerUser.schema";
import { connectToDatabase } from "@/database/db";
import { createSuccessResponse } from "@/lib/errors/error-handler";

const googleSignInSchema = z.object({
  email: z.string().email("Invalid email address"),
  name: z.string().min(1, "Name is required"),
  image: z.string().optional(),
  googleId: z.string().min(1, "Google ID is required"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await validateRequestBody(request, googleSignInSchema);
    await connectToDatabase();

    const { email, name, image, googleId } = body;

    // Check if user already exists
    let customerUser = await CustomerUserModel.findOne({
      $or: [{ email: email.toLowerCase() }, { googleId }],
    });

    if (customerUser) {
      // Update existing user with Google info if not already set
      if (!customerUser.googleId) {
        customerUser.googleId = googleId;
      }
      if (!customerUser.photo && image) {
        customerUser.photo = image;
      }
      customerUser.lastLogin = new Date();
      await customerUser.save();
    } else {
      // Create new customer user with Google OAuth
      // No dummy data - user will complete profile later
      customerUser = await CustomerUserModel.create({
        name,
        email: email.toLowerCase(),
        googleId,
        photo: image,
        status: "active",
        isGoogleUser: true,
        requiresProfileCompletion: true, // Flag to indicate profile needs completion
      });
    }

    // Return user data
    return createSuccessResponse(
      {
        user: customerUser.toJSON(),
      },
      StatusCodes.OK,
      "Google sign-in successful",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
