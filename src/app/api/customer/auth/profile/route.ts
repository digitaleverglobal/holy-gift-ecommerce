import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { handleApiError } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { CustomerUserModel } from "@/features/customer-user/schema/customerUser.schema";
import { connectToDatabase } from "@/database/db";
import { createSuccessResponse } from "@/lib/errors/error-handler";
import { bangladeshCities, thanasByCity } from "@/features/client/product/lib/bangladesh-locations";

const updateProfileSchema = z
  .object({
    customerId: z.string().min(1, "Customer ID is required"),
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

export async function PUT(request: NextRequest) {
  try {
    const body = await validateRequestBody(request, updateProfileSchema);
    await connectToDatabase();

    // Clean phone number
    const cleanPhone = body.phone.replace(/\D/g, "");

    // Check if phone is already taken by another user
    const existingByPhone = await CustomerUserModel.findOne({
      phone: cleanPhone,
      _id: { $ne: body.customerId },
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

    // Check if email is already taken by another user (if provided)
    if (body.email) {
      const existingByEmail = await CustomerUserModel.findOne({
        email: body.email.toLowerCase(),
        _id: { $ne: body.customerId },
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

    // Update customer user
    const customerUser = await CustomerUserModel.findByIdAndUpdate(
      body.customerId,
      {
        name: body.name,
        phone: cleanPhone,
        email: body.email ? body.email.toLowerCase() : undefined,
        address: body.address,
        district: body.district,
        thana: body.thana,
      },
      { new: true }
    );

    if (!customerUser) {
      return NextResponse.json(
        {
          success: false,
          error: {
            message: "Customer not found",
            code: "CUSTOMER_NOT_FOUND",
          },
          timestamp: new Date().toISOString(),
        },
        { status: StatusCodes.NOT_FOUND }
      );
    }

    return createSuccessResponse(
      {
        user: customerUser.toJSON(),
      },
      StatusCodes.OK,
      "Profile updated successfully"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
