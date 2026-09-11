import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { StoreConnectionAttemptModel } from "@/features/admin/integrations/schema/storeConnectionAttempt.schema";
import { StoreCredentialModel } from "@/features/admin/integrations/schema/storeCredential.schema";
import { invalidateConnectedStoresCache } from "@/features/admin/integrations/storeCache";
import { sha256 } from "@/integrations/core/hash";
import { getPublicIntegrationOrigin } from "@/integrations/core/publicIntegrationOrigin";
import {
  SHOPIFY_API_VERSION,
  SHOPIFY_SCOPES,
  shopifyAppConfig,
} from "@/integrations/shopify/config";
import { normalizeShopifyDomain } from "@/integrations/shopify/safeShopDomain";
import { getServerAuthSession } from "@/lib/authOptions";

const inputSchema = z.object({
  reconnect_store_id: z.string().regex(/^[a-f0-9]{24}$/i).optional(),
  store_url: z.string().trim().min(3).max(255),
  display_name: z.string().trim().min(2).max(150).optional(),
});

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: 401 },
    );
  }
  try {
    const input = inputSchema.parse(await request.json());
    const domain = normalizeShopifyDomain(input.store_url);
    const normalizedUrl = `https://${domain}`;
    const { clientId } = shopifyAppConfig();
    const publicOrigin = getPublicIntegrationOrigin();
    if (!publicOrigin.startsWith("https://")) {
      throw new Error("Shopify OAuth callback must use a public HTTPS URL");
    }
    await connectToDatabase();
    const existing = await ConnectedStoreModel.findOne({
      platform: "shopify",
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
      const credential = await StoreCredentialModel.findOne({
        connected_store_id: existing._id,
      })
        .select("scopes revoked_at")
        .lean();
      const grantedScopes = new Set(credential?.scopes || []);
      const needsScopeUpgrade =
        Boolean(credential?.revoked_at) ||
        SHOPIFY_SCOPES.some((scope) => !grantedScopes.has(scope));
      if (!needsScopeUpgrade) {
        return NextResponse.json(
          { success: false, message: "This Shopify store is already connected" },
          { status: 409 },
        );
      }
    }
    if (existing) {
      await StoreConnectionAttemptModel.updateMany(
        { connected_store_id: existing._id, status: "pending" },
        { $set: { status: "expired", consumed_at: new Date() } },
      );
    }
    const store = existing || new ConnectedStoreModel();
    store.display_name =
      input.display_name ||
      existing?.display_name ||
      domain.replace(/\.myshopify\.com$/, "");
    store.platform = "shopify";
    store.normalized_url = normalizedUrl;
    store.status = "connecting";
    store.is_active = true;
    store.public_webhook_key ||= randomBytes(24).toString("base64url");
    store.disconnected_at = undefined;
    store.api_version = SHOPIFY_API_VERSION;
    store.initial_sync = { products: "pending", orders: "webhook_only" };
    store.connected_by = new mongoose.Types.ObjectId(session.user._id);
    store.last_error_code = undefined;
    store.last_error_message = undefined;
    await store.save();

    const state = randomBytes(32).toString("base64url");
    await StoreConnectionAttemptModel.create({
      token_hash: sha256(state),
      connected_store_id: store._id,
      normalized_url: normalizedUrl,
      initiated_by: session.user._id,
      status: "pending",
      expires_at: new Date(Date.now() + 10 * 60 * 1000),
    });
    const redirectUri = `${publicOrigin}/api/integrations/shopify/auth/callback`;
    const authorizeUrl = new URL(`https://${domain}/admin/oauth/authorize`);
    authorizeUrl.searchParams.set("client_id", clientId);
    authorizeUrl.searchParams.set("scope", SHOPIFY_SCOPES.join(","));
    authorizeUrl.searchParams.set("redirect_uri", redirectUri);
    authorizeUrl.searchParams.set("state", state);
    await invalidateConnectedStoresCache();
    return NextResponse.json({
      success: true,
      data: {
        connected_store_id: store._id.toString(),
        authorize_url: authorizeUrl.toString(),
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message:
          error instanceof Error
            ? error.message
            : "Unable to connect Shopify store",
      },
      { status: 400 },
    );
  }
}
