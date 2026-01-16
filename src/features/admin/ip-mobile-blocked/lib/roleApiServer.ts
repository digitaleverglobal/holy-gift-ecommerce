import { connectToDatabase } from "@/database/db";
import { RoleModel } from "@/features/admin/role/schema/role.schema";
import type { RoleData } from "../types/systemSettingsTypes";

/**
 * Fetch all active roles from the database
 * Used for mobile login control configuration
 */
export async function getAllActiveRoles(): Promise<{
  success: boolean;
  data?: RoleData[];
  message?: string;
}> {
  try {
    await connectToDatabase();

    // Get all active roles
    const roles = await RoleModel.find({ status: "active" })
      .select("role_name slug status")
      .sort({ role_name: 1 })
      .lean();

    // Transform data for frontend
    const transformedData: RoleData[] = roles.map((role: any) => ({
      _id: role._id.toString(),
      role_name: role.role_name,
      slug: role.slug,
      status: role.status,
    }));

    return {
      success: true,
      data: transformedData,
    };
  } catch (error) {
    console.error("Error fetching roles:", error);
    return {
      success: false,
      message: "Failed to fetch roles",
      data: [],
    };
  }
}
