import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { PermissionModel } from "@/features/admin/permission/schema/permission.schema";
import permissionsSeedData from "@/data/permissions-seed.json";

export async function POST() {
  try {
    await connectToDatabase();

    await PermissionModel.insertMany(permissionsSeedData);

    return NextResponse.json({
      success: true,
      message: "Permissions seeded successfully",
      count: permissionsSeedData.length,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: "Failed to seed permissions",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
