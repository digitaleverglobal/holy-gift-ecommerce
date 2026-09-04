import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";
import {
  getOrderConfirmationSettings,
  OrderConfirmationSettingsModel,
} from "@/features/admin/order-confirmation/schema/orderConfirmationSettings.schema";

const updateSchema = z.object({
  enabled: z.boolean(),
  otp_expiry_seconds: z.number().int().min(60).max(900).optional(),
  resend_cooldown_seconds: z.number().int().min(30).max(300).optional(),
  max_verification_attempts: z.number().int().min(3).max(10).optional(),
  max_requests_per_hour: z.number().int().min(1).max(20).optional(),
  success_page_language: z.enum(["bn", "en"]).optional(),
});

async function requireAdmin() {
  const session = await getServerAuthSession();
  return Boolean(
    session?.user &&
      ["admin", "superadmin", "masteradmin"].includes(session.user.role) &&
      (await hasPermission(PERMISSIONS.SETTINGS.GENERAL)),
  );
}

export async function GET() {
  if (!(await requireAdmin()))
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  await connectToDatabase();
  return NextResponse.json({
    success: true,
    data: await getOrderConfirmationSettings(),
  });
}

export async function PATCH(request: NextRequest) {
  const session = await getServerAuthSession();
  if (!session?.user || !(await requireAdmin())) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success)
    return NextResponse.json(
      {
        success: false,
        message: "Invalid settings",
        errors: parsed.error.issues,
      },
      { status: 400 },
    );
  await connectToDatabase();
  const data = await OrderConfirmationSettingsModel.findOneAndUpdate(
    {},
    { $set: { ...parsed.data, updated_by: session.user._id } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  return NextResponse.json({ success: true, data });
}
