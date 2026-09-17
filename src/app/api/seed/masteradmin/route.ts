import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { AdminModel } from "@/features/admin/admins/schema/admin.schema";

export async function POST() {
  try {
    await connectToDatabase();

    const results = {
      masterAdmin: { inserted: 0, skipped: false },
    };

    // Seed Master Admin
    const masterAdminEmail = process.env.MASTERADMIN_MAIL;
    const masterAdminPassword = process.env.MASTERADMIN_PASSWORD;

    if (masterAdminEmail && masterAdminPassword) {
      const existingMasterAdmin = await AdminModel.findOne({
        email: masterAdminEmail,
      });

      if (!existingMasterAdmin) {
        await AdminModel.create({
          email: masterAdminEmail,
          password: masterAdminPassword,
          role: "masteradmin",
          isActive: true,
          name: "Master Admin",
        });
        results.masterAdmin.inserted = 1;
      } else {
        results.masterAdmin.skipped = true;
      }
    } else {
      results.masterAdmin.skipped = true;
    }

    return NextResponse.json({
      success: true,
      message:
        results.masterAdmin.inserted > 0
          ? "MasterAdmin seeded successfully"
          : "MasterAdmin seed skipped",
      results,
    });
  } catch (error: unknown) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to seed MasterAdmin",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
