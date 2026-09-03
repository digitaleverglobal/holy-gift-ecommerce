import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { ShopifyProductModel } from "@/features/admin/integrations/schema/channelCatalog.schema";
import { updateShopifyProductDetails } from "@/integrations/shopify/catalogSync";
import { getServerAuthSession } from "@/lib/authOptions";

const inputSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("set_active"), is_active: z.boolean() }),
  z.object({
    action: z.literal("update_details"),
    name: z.string().trim().min(1).max(200),
    price: z.number().finite().min(0).optional(),
  }),
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; productId: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }
  const { id, productId } = await context.params;
  if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(productId)) {
    return NextResponse.json(
      { success: false, message: "Invalid store or product ID" },
      { status: 400 },
    );
  }
  const parsed = inputSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Invalid product update" },
      { status: 400 },
    );
  }
  await connectToDatabase();
  const store = await ConnectedStoreModel.findOne({
    _id: id,
    platform: "shopify",
    status: { $ne: "disconnected" },
  }).select("_id");
  if (!store) {
    return NextResponse.json(
      { success: false, message: "Shopify store not found" },
      { status: 404 },
    );
  }
  const product = await ShopifyProductModel.findOne({
    _id: productId,
    connected_store_id: store._id,
    archived_at: null,
  });
  if (!product) {
    return NextResponse.json(
      { success: false, message: "Shopify product not found" },
      { status: 404 },
    );
  }
  if (parsed.data.action === "set_active") {
    product.is_active = parsed.data.is_active;
    await product.save();
    return NextResponse.json({
      success: true,
      message: parsed.data.is_active
        ? "Product activated for new Shopify orders"
        : "Product deactivated; new Shopify orders containing it will be ignored",
      data: product.toJSON(),
    });
  }
  try {
    const updated = await updateShopifyProductDetails(
      store._id.toString(),
      product.external_product_id,
      { name: parsed.data.name, price: parsed.data.price },
    );
    return NextResponse.json({
      success: true,
      message: "Product updated locally and in Shopify",
      data: updated,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to update Shopify product",
      },
      { status: 502 },
    );
  }
}
