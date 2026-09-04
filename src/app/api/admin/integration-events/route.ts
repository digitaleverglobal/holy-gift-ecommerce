import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { IntegrationEventModel } from "@/features/admin/integrations/schema/integrationEvent.schema";
import { getServerAuthSession } from "@/lib/authOptions";

export async function GET(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json({ success: false }, { status: 401 });
  }
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") || 1));
  const limit = Math.min(100, Math.max(1, Number(url.searchParams.get("limit") || 25)));
  const storeId = url.searchParams.get("connected_store_id");
  const filter: Record<string, unknown> = { platform: "woocommerce" };
  if (storeId) {
    if (!mongoose.isValidObjectId(storeId)) {
      return NextResponse.json({ success: false }, { status: 400 });
    }
    filter.connected_store_id = new mongoose.Types.ObjectId(storeId);
  }
  await connectToDatabase();
  const [events, total] = await Promise.all([
    IntegrationEventModel.find(filter)
      .select("-parsed_payload")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    IntegrationEventModel.countDocuments(filter),
  ]);
  return NextResponse.json({ success: true, data: events, meta: { page, limit, total } });
}

