"use server";

import { cookies } from "next/headers";
import { ProfileResponse } from "../../types/profile.types";
import { getServerAuthSession } from "@/lib/authOptions";
import { connectToDatabase } from "@/database/db";
import { CustomerUserModel } from "@/features/customer-user/schema/customerUser.schema";

/**
 * Get customer profile data
 */
export const getCustomerProfile = async (): Promise<ProfileResponse> => {
  const session = await getServerAuthSession();

  if (!session?.user?._id) {
    throw new Error("Unauthorized");
  }

  try {
    await connectToDatabase();

    const customerUser = await CustomerUserModel.findById(session.user._id)
      .select("-password")
      .lean();

    if (!customerUser) {
      throw new Error("Customer not found");
    }

    // Convert to plain object using JSON parse/stringify to remove any Mongoose types
    const plainProfile = JSON.parse(JSON.stringify(customerUser)) as any;

    return {
      success: true,
      data: {
        user: plainProfile,
      },
      timestamp: new Date().toISOString(),
    };
  } catch (error: any) {
    console.error("Profile fetch error:", error);
    throw new Error(error?.message || "Failed to fetch profile");
  }
};
