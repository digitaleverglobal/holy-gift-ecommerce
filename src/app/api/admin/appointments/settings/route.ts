import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { SerialSettingModel } from "@/features/admin/appointments/schema/serialSetting.schema";
import { hasPermission } from "@/lib/permissions/server";
import { PERMISSIONS } from "@/features/admin/permission/lib/constants";

export async function GET() {
  await connectToDatabase();
  const allowed = await hasPermission(PERMISSIONS.APPOINTMENT.SETTINGS as any);
  if (!allowed)
    return NextResponse.json(
      { success: false, message: "Forbidden" },
      { status: 403 },
    );
  const setting = (await SerialSettingModel.findOne()) || null;
  return NextResponse.json({ success: true, data: setting });
}

export async function PUT(req: Request) {
  await connectToDatabase();
  const allowed = await hasPermission(PERMISSIONS.APPOINTMENT.SETTINGS as any);
  if (!allowed)
    return NextResponse.json(
      { success: false, message: "Forbidden" },
      { status: 403 },
    );
  const body = await req.json();
  const { prefix, digits, start_from, reset } = body;
  let setting =
    (await SerialSettingModel.findOne()) ||
    (await SerialSettingModel.create({}));
  if (typeof prefix !== "undefined") setting.prefix = prefix;
  if (typeof digits !== "undefined") setting.digits = digits;
  if (typeof start_from !== "undefined") setting.start_from = start_from;
  if (typeof reset !== "undefined") setting.reset = reset;

  await setting.save();
  return NextResponse.json({ success: true, data: setting });
}
