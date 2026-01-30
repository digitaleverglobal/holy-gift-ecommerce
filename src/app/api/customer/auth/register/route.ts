import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { handleApiError } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { CustomerUserModel } from "@/features/customer-user/schema/customerUser.schema";
import { connectToDatabase } from "@/database/db";
import { createSuccessResponse } from "@/lib/errors/error-handler";
import { bangladeshCities, thanasByCity } from "@/features/client/product/lib/bangladesh-locations";

const registerSchema = z
  .object({
    name: z
      .string()
      .min(1, "Name is required")
      .min(2, "Name must be at least 2 characters long")
      .max(100, "Name cannot exceed 100 characters"),
    phone: z
      .string()
      .min(1, "Phone is required")
      .regex(/^01[3-9]\d{8}$/, "Please enter a valid Bangladesh phone number"),
    email: z
      .string()
      .email("Invalid email address")
      .optional()
      .or(z.literal("")),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long"),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your password"),
    agreeTerms: z
      .boolean()
      .refine((val) => val === true, "You must agree to the terms and conditions"),
    address: z
      .string()
      .min(1, "Address is required")
      .min(5, "Address must be at least 5 characters long")
      .max(500, "Address cannot exceed 500 characters"),
    district: z
      .string()
      .min(1, "District is required")
      .refine(
        (val) => bangladeshCities.includes(val as any),
        "Please select a valid district"
      ),
    thana: z.string().min(1, "Thana is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine(
    (data) => {
      const availableThanas = thanasByCity[data.district] || [];
      return availableThanas.includes(data.thana);
    },
    {
      message: "Please select a valid thana for the selected district",
      path: ["thana"],
    }
  )
  .transform((data) => ({
    ...data,
    email: data.email === "" ? undefined : data.email,
  }));

export async function POST(request: NextRequest) {
  try {
    const body = await validateRequestBody(request, registerSchema);
    await connectToDatabase();

    // Clean phone number (remove any non-digits)
    const cleanPhone = body.phone.replace(/\D/g, "");

    // Check if phone already exists
    const existingByPhone = await CustomerUserModel.findOne({
      phone: cleanPhone,
    });

    if (existingByPhone) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Phone number is already registered",
            code: "PHONE_EXISTS",
          },
          timestamp: new Date().toISOString(),
        },
        { status: StatusCodes.CONFLICT }
      );
    }

    // Check if email already exists (if provided)
    if (body.email) {
      const existingByEmail = await CustomerUserModel.findOne({
        email: body.email.toLowerCase(),
      });

      if (existingByEmail) {
        return NextResponse.json(
          {
            success: false,
            error: {
              message: "Email is already registered",
              code: "EMAIL_EXISTS",
            },
            timestamp: new Date().toISOString(),
          },
          { status: StatusCodes.CONFLICT }
        );
      }
    }

    // Validate thana belongs to district
    const availableThanas = thanasByCity[body.district] || [];
    if (!availableThanas.includes(body.thana)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Invalid thana for the selected district",
            code: "INVALID_THANA",
          },
          timestamp: new Date().toISOString(),
        },
        { status: StatusCodes.BAD_REQUEST }
      );
    }

    // Create new customer user
    const customerUser = await CustomerUserModel.create({
      name: body.name,
      phone: cleanPhone,
      email: body.email ? body.email.toLowerCase() : undefined,
      password: body.password,
      address: body.address,
      district: body.district,
      thana: body.thana,
      status: "active", // Default status is active
    });

    // Return user data (password will be excluded by schema transform)
    return createSuccessResponse(
      {
        user: customerUser.toJSON(),
      },
      StatusCodes.CREATED,
      "Registration successful"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
