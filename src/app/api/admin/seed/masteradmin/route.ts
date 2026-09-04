import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import type { NextRequest } from "next/server";

/**
 * POST /api/admin/seed/masteradmin
 * Creates or updates the MasterAdmin user from environment variables
 * Only accessible by existing MasterAdmin or SuperAdmin
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerAuthSession();

    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // Only MasterAdmin or SuperAdmin can create/update MasterAdmin
    const userRole = session.user.role;
    if (userRole !== "masteradmin" && userRole !== "superadmin") {
      return NextResponse.json(
        { success: false, message: "Forbidden - insufficient permissions" },
        { status: 403 }
      );
    }

    await connectToDatabase();

    const masterAdminEmail = process.env.MASTERADMIN_MAIL;
    const masterAdminPassword = process.env.MASTERADMIN_PASSWORD;

    if (!masterAdminEmail || !masterAdminPassword) {
      return NextResponse.json(
        {
          success: false,
          message:
            "MASTERADMIN_MAIL and MASTERADMIN_PASSWORD environment variables must be set",
        },
        { status: 400 }
      );
    }

    const existingMasterAdmin = await AdminModel.findOne({
      email: masterAdminEmail,
    });

    if (existingMasterAdmin) {
      // Update existing MasterAdmin
      existingMasterAdmin.password = masterAdminPassword;
      existingMasterAdmin.role = "masteradmin";
      existingMasterAdmin.isActive = true;
      if (!existingMasterAdmin.name) {
        existingMasterAdmin.name = "Master Admin";
      }
      await existingMasterAdmin.save();

      return NextResponse.json({
        success: true,
        message: "MasterAdmin updated successfully",
        data: {
          email: existingMasterAdmin.email,
          role: existingMasterAdmin.role,
          isActive: existingMasterAdmin.isActive,
        },
      });
    }

    // Create new MasterAdmin
    const masterAdmin = await AdminModel.create({
      email: masterAdminEmail,
      password: masterAdminPassword,
      role: "masteradmin",
      isActive: true,
      name: "Master Admin",
    });

    return NextResponse.json({
      success: true,
      message: "MasterAdmin created successfully",
      data: {
        email: masterAdmin.email,
        role: masterAdmin.role,
        isActive: masterAdmin.isActive,
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to create/update MasterAdmin",
        error: error.message,
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/admin/seed/masteradmin
 * Check if MasterAdmin exists
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();

    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // Only MasterAdmin or SuperAdmin can check
    const userRole = session.user.role;
    if (userRole !== "masteradmin" && userRole !== "superadmin") {
      return NextResponse.json(
        { success: false, message: "Forbidden - insufficient permissions" },
        { status: 403 }
      );
    }

    await connectToDatabase();

    const masterAdminEmail = process.env.MASTERADMIN_MAIL;
    const hasCredentials = !!(
      masterAdminEmail && process.env.MASTERADMIN_PASSWORD
    );

    const existingMasterAdmin = await AdminModel.findOne({
      role: "masteradmin",
    }).select("email role isActive createdAt");

    return NextResponse.json({
      success: true,
      exists: !!existingMasterAdmin,
      hasCredentials,
      data: existingMasterAdmin
        ? {
            email: existingMasterAdmin.email,
            role: existingMasterAdmin.role,
            isActive: existingMasterAdmin.isActive,
            createdAt: existingMasterAdmin.createdAt,
          }
        : null,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to check MasterAdmin status",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
