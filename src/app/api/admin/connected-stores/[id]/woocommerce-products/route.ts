import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { WooCommerceProductModel } from "@/features/admin/integrations/schema/channelCatalog.schema";
import { getServerAuthSession } from "@/lib/authOptions";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }

  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json(
      { success: false, message: "Invalid store ID" },
      { status: 400 },
    );
  }

  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page") || 1));
  const limit = Math.min(
    100,
    Math.max(1, Number(url.searchParams.get("limit") || 50)),
  );
  const search = url.searchParams.get("search")?.trim();

  await connectToDatabase();
  const store = await ConnectedStoreModel.findOne({
    _id: id,
    platform: "woocommerce",
  }).select("_id");
  if (!store) {
    return NextResponse.json(
      { success: false, message: "WooCommerce store not found" },
      { status: 404 },
    );
  }

  const filter: Record<string, unknown> = {
    connected_store_id: store._id,
    archived_at: null,
  };
  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [{ name: pattern }, { sku: pattern }];
  }

  const [products, total] = await Promise.all([
    WooCommerceProductModel.find(filter)
      .sort({ external_product_id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select(
        "external_product_id name sku product_type status is_active permalink images price regular_price sale_price stock_status stock_quantity last_synced_at",
      )
      .lean(),
    WooCommerceProductModel.countDocuments(filter),
  ]);

  return NextResponse.json({
    success: true,
    data: products,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}
