import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { getServerAuthSession } from "@/lib/authOptions";
import { DeliverySettingsModel } from "@/features/admin/deliveryPartners/schema/deliverySettingsSchema";

const settingsSchema = z.object({
  cart_total_free_delivery_enabled: z.boolean(),
  cart_total_free_delivery_minimum: z.number().min(0),
});

export async function GET() {
  const session = await getServerAuthSession();
  if (!session?.user)
    return NextResponse.json({ success: false }, { status: 401 });
  await connectToDatabase();
  const data = await DeliverySettingsModel.findOne({ key: "global" }).lean();
  return NextResponse.json({
    success: true,
    data: data || {
      key: "global",
      cart_total_free_delivery_enabled: false,
      cart_total_free_delivery_minimum: 0,
    },
  });
}

export async function PUT(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user)
    return NextResponse.json({ success: false }, { status: 401 });
  const parsed = settingsSchema.parse(await request.json());
  await connectToDatabase();
  const data = await DeliverySettingsModel.findOneAndUpdate(
    { key: "global" },
    { $set: parsed },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).lean();
  return NextResponse.json({ success: true, data });
}
