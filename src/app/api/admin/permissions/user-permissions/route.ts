import { NextRequest, NextResponse } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";
import { PermissionCode } from "@/features/admin/permission/lib/constants";
import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();

    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return NextResponse.json({
        success: true,
        data: [],
        message: "Safe mode is active",
      });
    }

    const user = session.user;

    // Connect to database
    await connectToDatabase();

    // If user is superadmin or masteradmin, return all permissions
    if (user.role === "superadmin" || user.role === "masteradmin") {
      // Import all permissions dynamically to get the full list
      const { PERMISSIONS } =
        await import("@/features/admin/permission/lib/constants");

      const allPermissions: PermissionCode[] = [];
      Object.values(PERMISSIONS).forEach((featurePermissions) => {
        Object.values(featurePermissions).forEach((permission) => {
          if (typeof permission === "string") {
            allPermissions.push(permission as PermissionCode);
          }
        });
      });

      return NextResponse.json({
        success: true,
        data: allPermissions,
        isSuper: true,
        message: "Superadmin/Masteradmin has all permissions",
      });
    }

    // For other roles, fetch permissions from database
    if (!user.role) {
      return NextResponse.json({
        success: true,
        data: [],
        message: "No admin role assigned",
      });
    }

    // Fetch user permissions from database
    const rolePermissions = await getUserRolePermissions(user.email, user.role);

    return NextResponse.json({
      success: true,
      data: rolePermissions,
      isSuper: false,
      message: "User permissions fetched successfully",
    });
  } catch (error) {
    console.error("Error fetching user permissions:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
        data: [],
        isSuper: false,
      },
      { status: 500 },
    );
  }
}

// Function to get role permissions from database
async function getUserRolePermissions(
  userEmail: string,
  userRole: string,
): Promise<PermissionCode[]> {
  try {
    // Find the admin user to get their admin_role reference
    const adminUser = await AdminModel.findOne({ email: userEmail }).populate({
      path: "admin_role",
      populate: {
        path: "permissions",
        model: "Permission",
      },
    });

    if (!adminUser || !adminUser.admin_role) {
      console.log(`No admin role found for user: ${userEmail}`);
      return [];
    }

    // Extract permission codes from the populated permissions
    const adminRole = adminUser.admin_role as any;
    const permissions = adminRole.permissions || [];
    return permissions.map(
      (permission: any) => permission.permission_code as PermissionCode,
    );
  } catch (error) {
    console.error("Error fetching role permissions from database:", error);
    return [];
  }
}
