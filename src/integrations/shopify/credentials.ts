import "server-only";
import { StoreCredentialModel } from "@/features/admin/integrations/schema/storeCredential.schema";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { integrationLog } from "@/integrations/core/logger";
import { shopifyAppConfig } from "./config";
import { normalizeShopifyDomain } from "./safeShopDomain";

interface ShopifyTokenResponse {
  access_token: string;
  scope?: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
}

const refreshes = new Map<string, Promise<string>>();

function expiresAt(seconds?: number) {
  return seconds ? new Date(Date.now() + seconds * 1000) : undefined;
}

async function refreshShopifyToken(connectedStoreId: string) {
  const [store, credential] = await Promise.all([
    ConnectedStoreModel.findOne({
      _id: connectedStoreId,
      platform: "shopify",
    }).select("normalized_url"),
    StoreCredentialModel.findOne({ connected_store_id: connectedStoreId })
      .select(
        "+access_token +refresh_token expires_at refresh_token_expires_at",
      )
      .lean(),
  ]);
  if (!store || !credential?.refresh_token) {
    throw new Error("Shopify refresh credentials are unavailable");
  }
  if (
    credential.refresh_token_expires_at &&
    credential.refresh_token_expires_at <= new Date()
  ) {
    throw new Error("Shopify authorization has expired; reconnect the store");
  }
  const { clientId, clientSecret } = shopifyAppConfig();
  const domain = normalizeShopifyDomain(store.normalized_url);
  const response = await fetch(`https://${domain}/admin/oauth/access_token`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: "refresh_token",
      refresh_token: credential.refresh_token,
    }),
    cache: "no-store",
  });
  const data = (await response.json().catch(() => null)) as
    | ShopifyTokenResponse
    | { error?: string; error_description?: string }
    | null;
  if (!response.ok || !data || !("access_token" in data)) {
    throw new Error(
      `Unable to refresh Shopify access: ${
        data && "error_description" in data
          ? data.error_description || data.error
          : `HTTP ${response.status}`
      }`,
    );
  }
  await StoreCredentialModel.updateOne(
    { _id: credential._id },
    {
      $set: {
        access_token: data.access_token,
        refresh_token: data.refresh_token || credential.refresh_token,
        scopes: (data.scope || "").split(",").filter(Boolean),
        expires_at: expiresAt(data.expires_in),
        refresh_token_expires_at:
          expiresAt(data.refresh_token_expires_in) ||
          credential.refresh_token_expires_at,
        rotated_at: new Date(),
      },
    },
  );
  integrationLog("shopify.access_token_refreshed", {
    store_id: connectedStoreId,
  });
  return data.access_token;
}

export async function loadShopifyAccessToken(connectedStoreId: string) {
  const credential = await StoreCredentialModel.findOne({
    connected_store_id: connectedStoreId,
    credential_type: "shopify_offline_access_token",
    revoked_at: { $exists: false },
  })
    .select("+access_token expires_at")
    .lean();
  if (!credential?.access_token) {
    throw new Error("Shopify access token is unavailable");
  }
  if (
    !credential.expires_at ||
    credential.expires_at.getTime() > Date.now() + 5 * 60 * 1000
  ) {
    return credential.access_token;
  }
  const existing = refreshes.get(connectedStoreId);
  if (existing) return existing;
  const pending = refreshShopifyToken(connectedStoreId).finally(() => {
    refreshes.delete(connectedStoreId);
  });
  refreshes.set(connectedStoreId, pending);
  return pending;
}
