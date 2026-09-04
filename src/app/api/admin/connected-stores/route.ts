import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import {
  ShopifyProductModel,
  WooCommerceProductModel,
} from "@/features/admin/integrations/schema/channelCatalog.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import {
  cacheConnectedStores,
  getCachedConnectedStores,
  invalidateConnectedStoresCache,
} from "@/features/admin/integrations/storeCache";
import { getServerAuthSession } from "@/lib/authOptions";

export async function GET() {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }
  await connectToDatabase();
  const staleConnections = await ConnectedStoreModel.updateMany(
    {
      status: "connecting",
      credential_id: { $exists: false },
      updatedAt: { $lt: new Date(Date.now() - 11 * 60 * 1000) },
    },
    {
      $set: {
        status: "auth_error",
        last_error_code: "authorization_callback_timeout",
        last_error_message:
          "The store did not complete the authorization callback. Verify the public callback URL and reconnect.",
      },
    },
  );
  if (staleConnections.modifiedCount) {
    await invalidateConnectedStoresCache();
  }
  const cached = await getCachedConnectedStores<unknown[]>();
  if (cached) {
    return NextResponse.json({ success: true, data: cached });
  }
  const storeDocuments = await ConnectedStoreModel.find().sort({ createdAt: -1 }).lean();
  const stores = await Promise.all(
    storeDocuments.map(async (store) => {
      const [productCount, webhookCount] = await Promise.all([
        (store.platform === "shopify"
          ? ShopifyProductModel
          : WooCommerceProductModel
        ).countDocuments({ connected_store_id: store._id, archived_at: null }),
        StoreWebhookModel.countDocuments({ connected_store_id: store._id }),
      ]);
      return {
        ...store,
        product_count: productCount,
        webhook_count: webhookCount,
      };
    }),
  );
  await cacheConnectedStores(stores);
  return NextResponse.json({ success: true, data: stores });
}
