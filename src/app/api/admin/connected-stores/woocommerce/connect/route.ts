import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { StoreConnectionAttemptModel } from "@/features/admin/integrations/schema/storeConnectionAttempt.schema";
import { getServerAuthSession } from "@/lib/authOptions";
import { sha256 } from "@/integrations/core/hash";
import { getPublicIntegrationOrigin } from "@/integrations/core/publicIntegrationOrigin";
import { assertSafePublicStoreUrl } from "@/integrations/woocommerce/safeStoreUrl";
import { invalidateConnectedStoresCache } from "@/features/admin/integrations/storeCache";
import { getSiteSettings } from "@/lib/site-settings/server";

const inputSchema = z.object({
  reconnect_store_id: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
  store_url: z.string().min(4).max(2048),
  display_name: z.string().trim().min(2).max(150).optional(),
});

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 401 });
  }

  try {
    const input = inputSchema.parse(await request.json());
    const normalizedUrl = await assertSafePublicStoreUrl(input.store_url);
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL;
    if (!baseUrl) throw new Error("NEXT_PUBLIC_BASE_URL is not configured");
    const appOrigin = new URL(baseUrl).origin;
    if (process.env.NODE_ENV === "production" && !appOrigin.startsWith("https://")) {
      throw new Error("NEXT_PUBLIC_BASE_URL must use HTTPS in production");
    }
    const publicIntegrationOrigin = getPublicIntegrationOrigin();

    await connectToDatabase();
    const existing = await ConnectedStoreModel.findOne({
      platform: "woocommerce",
      normalized_url: normalizedUrl,
    }).select("+public_webhook_key");
    if (
      input.reconnect_store_id &&
      existing?._id.toString() !== input.reconnect_store_id
    ) {
      return NextResponse.json(
        { success: false, message: "The store to reconnect was not found" },
        { status: 404 },
      );
    }
    if (
      !input.reconnect_store_id &&
      existing &&
      ["active", "syncing", "paused"].includes(existing.status)
    ) {
      return NextResponse.json(
        { success: false, message: "This WooCommerce store is already connected" },
        { status: 409 },
      );
    }

    if (existing) {
      await StoreConnectionAttemptModel.updateMany(
        { connected_store_id: existing._id, status: "pending" },
        { $set: { status: "expired", consumed_at: new Date() } },
      );
    }

    const publicWebhookKey = randomBytes(24).toString("base64url");
    const connectedStore = existing || new ConnectedStoreModel();
    connectedStore.display_name =
      input.display_name ||
      existing?.display_name ||
      new URL(normalizedUrl).hostname;
    connectedStore.platform = "woocommerce";
    connectedStore.normalized_url = normalizedUrl;
    connectedStore.status = "connecting";
    connectedStore.public_webhook_key ||= publicWebhookKey;
    connectedStore.is_active = true;
    connectedStore.disconnected_at = undefined;
    connectedStore.api_version = "wc/v3";
    connectedStore.initial_sync = { products: "pending", orders: "webhook_only" };
    connectedStore.connected_by = new mongoose.Types.ObjectId(session.user._id);
    connectedStore.last_error_code = undefined;
    connectedStore.last_error_message = undefined;
    await connectedStore.save();
    await invalidateConnectedStoresCache();

    const connectionToken = randomBytes(32).toString("base64url");
    await StoreConnectionAttemptModel.create({
      token_hash: sha256(connectionToken),
      connected_store_id: connectedStore._id,
      normalized_url: normalizedUrl,
      initiated_by: session.user._id,
      status: "pending",
      expires_at: new Date(Date.now() + 10 * 60 * 1000),
    });

    const authorizeUrl = new URL("/wc-auth/v1/authorize", normalizedUrl);
    // Shown to the store owner on WooCommerce's approval screen. (Webhook
    // names keep their fixed "Holy Gift Commerce:" prefix: it is how
    // existing webhooks are found again, not a display name.)
    authorizeUrl.searchParams.set(
      "app_name",
      `${(await getSiteSettings()).siteName} Commerce`,
    );
    authorizeUrl.searchParams.set("scope", "read_write");
    authorizeUrl.searchParams.set("user_id", connectionToken);
    authorizeUrl.searchParams.set(
      "return_url",
      `${appOrigin}/admin/integrations/woocommerce/return`,
    );
    authorizeUrl.searchParams.set(
      "callback_url",
      `${publicIntegrationOrigin}/api/integrations/woocommerce/auth/callback`,
    );

    return NextResponse.json({
      success: true,
      data: {
        connected_store_id: connectedStore._id.toString(),
        authorize_url: authorizeUrl.toString(),
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to connect store";
    return NextResponse.json({ success: false, message }, { status: 400 });
  }
}
