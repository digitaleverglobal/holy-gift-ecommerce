// app/api/permissions/check/route.ts
import { NextRequest, NextResponse } from "next/server";
import { hasPermission } from "@/lib/permissions/server"; // Adjust path
import { PermissionCode } from "@/features/admin/permission/lib/constants";

export async function POST(request: NextRequest) {
  try {
    const { actionCodes }: { actionCodes: PermissionCode | PermissionCode[] } =
      await request.json();
    if (!actionCodes) {
      return NextResponse.json(
        { error: "Missing actionCodes" },
        { status: 400 }
      );
    }

    const result = await hasPermission(actionCodes);
    return NextResponse.json(result);
  } catch (error) {
    console.error("API permission check error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
