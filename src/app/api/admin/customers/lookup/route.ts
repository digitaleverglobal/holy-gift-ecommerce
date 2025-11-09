import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { CustomerModel } from "@/features/admin/customer/schema/customerSchema";
import {
  createSuccessResponse,
  handleApiError,
} from "@/lib/errors/error-handler";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    let phone = searchParams.get("phone");

    if (!phone) {
      // return NextResponse.json(
      //   { error: "Phone number is required" },
      //   { status: 400 }
      // );
      return createSuccessResponse(null, 400, "Phone number is required");
    }

    await connectToDatabase();

    // Clean and normalize phone number
    const originalPhone = phone.trim();

    // Remove all non-digit characters to get clean digits
    const digitsOnly = originalPhone.replace(/\D/g, "");

    // Determine the mobile number part (without country code)
    let mobileNumber = "";

    if (digitsOnly.startsWith("88") && digitsOnly.length === 13) {
      // Input: 8801826150764 -> mobile: 1826150764
      mobileNumber = digitsOnly.substring(2);
    } else if (digitsOnly.startsWith("0") && digitsOnly.length === 11) {
      // Input: 01826150764 -> mobile: 1826150764
      mobileNumber = digitsOnly;
    } else if (digitsOnly.length === 10) {
      // Input: 1826150764 -> mobile: 1826150764
      mobileNumber = digitsOnly;
    } else {
      // Fallback: use digits as-is
      mobileNumber = digitsOnly;
    }

    // Since database stores as +8801826150764, create the normalized format
    const normalizedPhone = `+88${mobileNumber}`;

    // Create search patterns - prioritize the database format
    const phonePatterns = new Set<string>();

    // Primary pattern (what's stored in database)
    phonePatterns.add(normalizedPhone); // +8801826150764

    // Alternative patterns (in case database has variations)
    phonePatterns.add(`88${mobileNumber}`); // 8801826150764
    phonePatterns.add(`0${mobileNumber}`); // 01826150764
    phonePatterns.add(mobileNumber); // 1826150764
    phonePatterns.add(originalPhone); // Original input as fallback

    // Convert Set to Array for MongoDB query
    const searchPatterns = Array.from(phonePatterns);

    console.log(
      `Input: ${originalPhone}, Mobile: ${mobileNumber}, Normalized: ${normalizedPhone}`
    );
    console.log(`Searching for phone patterns:`, searchPatterns);

    // Find customer by trying different phone number formats
    const customer = await CustomerModel.findOne({
      phone: { $in: searchPatterns },
    })
      .populate("customer_tag", "name")
      .lean();

    if (!customer) {
      // return NextResponse.json(
      //   { message: "Customer not found" },
      //   { status: 404 }
      // );
      return createSuccessResponse(null, 404, "Customer not found");
    }

    // Transform the response to match the form structure
    const customerData = {
      name: (customer as any).name,
      phone: (customer as any).phone,
      alternativeNumber: (customer as any).alternative_phone || "",
      email: (customer as any).email || "",
      address: (customer as any).address,
      district: (customer as any).district,
      city: (customer as any).city || "",
      thana: (customer as any).thana || "",
      area_village: (customer as any).area_village || "",
      customerTag: (customer as any).customer_tag?._id?.toString() || "",
      totalOrders: (customer as any).total_order || 0,
      completedOrders: (customer as any).total_completed_order || 0,
    };

    // return NextResponse.json({
    //   success: true,
    //   data: customerData,
    // });
    return createSuccessResponse(customerData, 200, "Customer found");
  } catch (error) {
    // console.error("Error fetching customer:", error);
    // return NextResponse.json(
    //   { error: "Internal server error" },
    //   { status: 500 }
    // );
    return handleApiError(error);
  }
}
