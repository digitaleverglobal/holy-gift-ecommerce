import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { StatusCodes } from "http-status-codes";
import { handleApiError } from "@/lib/errors/error-handler";
import { validateRequestBody } from "@/utils/validation";
import { CustomerUserModel } from "@/features/customer-user/schema/customerUser.schema";
import { connectToDatabase } from "@/database/db";
import { createSuccessResponse } from "@/lib/errors/error-handler";
import {
  bangladeshCities,
  thanasByCity,
} from "@/features/client/product/lib/bangladesh-locations";
import { uploadToSpaces } from "@/lib/uploadToCloud";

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
        "Please select a valid district",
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
    },
  )
  .transform((data) => ({
    ...data,
    email: data.email === "" ? undefined : data.email,
  }));

export async function PUT(request: NextRequest) {
  try {
    const formData = await request.formData();

    // Extract fields from FormData
    const customerId = formData.get("customerId") as string;
    const name = formData.get("name") as string;
    const phone = formData.get("phone") as string;
    const email = formData.get("email") as string;
    const address = formData.get("address") as string;
    const district = formData.get("district") as string;
    const thana = formData.get("thana") as string;
    const imageFile = formData.get("image_file") as File | null;

    // Validate the data
    const validatedData = updateProfileSchema.parse({
      customerId,
      name,
      phone,
      email: email || undefined,
      address,
      district,
      thana,
    });

    await connectToDatabase();

    // Clean phone number
    const cleanPhone = validatedData.phone.replace(/\D/g, "");

    // Upload photo if provided
    let photoUrl: string | undefined;
    if (imageFile) {
      try {
        const uploadResult = await uploadToSpaces({
          file: imageFile,
          folderName: "customer-profiles",
        });

        if (!uploadResult.success || !uploadResult.relativePath) {
          throw new Error(uploadResult.error || "Upload failed");
        }

        photoUrl = uploadResult.relativePath;
      } catch (error) {
        console.error("Photo upload error:", error);
        return NextResponse.json(
          {
            success: false,
            error: {
              message: "Failed to upload photo",
              code: "UPLOAD_ERROR",
            },
            timestamp: new Date().toISOString(),
          },
          { status: StatusCodes.INTERNAL_SERVER_ERROR },
        );
      }
    }

    // Check if email is already in use
    if (validatedData.email) {
      const existingByEmail = await CustomerUserModel.findOne({
        email: validatedData.email.toLowerCase(),
        _id: { $ne: validatedData.customerId },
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
          { status: StatusCodes.CONFLICT },
        );
      }
    }

    // Prepare update data
    const updateData: any = {
      name: validatedData.name,
      phone: cleanPhone,
      email: validatedData.email
        ? validatedData.email.toLowerCase()
        : undefined,
      address: validatedData.address,
      district: validatedData.district,
      thana: validatedData.thana,
    };

    // Add photo URL if uploaded
    if (photoUrl) {
      updateData.photo = photoUrl;
    }

    // Update customer user
    const customerUser = await CustomerUserModel.findByIdAndUpdate(
      validatedData.customerId,
      updateData,
      { new: true },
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
        { status: StatusCodes.NOT_FOUND },
      );
    }

    return createSuccessResponse(
      {
        user: customerUser.toJSON(),
      },
      StatusCodes.OK,
      "Profile updated successfully",
    );
  } catch (error) {
    return handleApiError(error);
  }
}
