import { createHmac, timingSafeEqual } from "node:crypto";
import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { StoreConnectionAttemptModel } from "@/features/admin/integrations/schema/storeConnectionAttempt.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import { StoreCredentialModel } from "@/features/admin/integrations/schema/storeCredential.schema";
import { invalidateConnectedStoresCache } from "@/features/admin/integrations/storeCache";
import { sha256 } from "@/integrations/core/hash";
import {
  dispatchPendingIntegrationJobs,
  enqueueIntegrationJob,
} from "@/integrations/core/jobQueue";
import { integrationLog } from "@/integrations/core/logger";
import { getPublicIntegrationOrigin } from "@/integrations/core/publicIntegrationOrigin";
import { shopifyAppConfig } from "@/integrations/shopify/config";
import { normalizeShopifyDomain } from "@/integrations/shopify/safeShopDomain";

interface TokenResponse {
  access_token: string;
  scope?: string;
  expires_in?: number;
  refresh_token?: string;
  refresh_token_expires_in?: number;
  error?: string;
  error_description?: string;
}

type OAuthFailureStage =
  | "configuration"
  | "callback_validation"
  | "attempt_lookup"
  | "shop_validation"
  | "token_exchange"
  | "persistence"
  | "job_dispatch";

function callbackFailureMessage(stage: OAuthFailureStage, error: unknown) {
  if (stage === "shop_validation") {
    return "Shopify returned a different store than the one entered. Reconnect using that store's permanent .myshopify.com domain and authorize the same store.";
  }
  if (stage === "attempt_lookup") {
    return "The Shopify authorization request expired or was already used. Start the connection again.";
  }
  if (stage === "token_exchange") {
    return error instanceof Error
      ? error.message
      : "Shopify did not issue an access token. Start the connection again.";
  }
  return "Shopify authorization could not be completed. Verify the app redirect URL and reconnect.";
}

function validCallbackHmac(url: URL, secret: string) {
  const received = url.searchParams.get("hmac") || "";
  const message = [...url.searchParams.entries()]
    .filter(([key]) => key !== "hmac" && key !== "signature")
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  const expected = createHmac("sha256", secret).update(message).digest("hex");
  const left = Buffer.from(received, "utf8");
  const right = Buffer.from(expected, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

function adminReturn(requestUrl: string, result: string) {
  const origin = new URL(requestUrl).origin;
  const configured = process.env.NEXT_PUBLIC_BASE_URL;
  const base = configured ? new URL(configured).origin : origin;
  return new URL(`/admin/settings/commerce?shopify=${result}`, base);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const shop = url.searchParams.get("shop");
  const timestamp = Number(url.searchParams.get("timestamp") || 0);
  let matchedAttempt:
    | { id: mongoose.Types.ObjectId; storeId: mongoose.Types.ObjectId }
    | undefined;
  let failureStage: OAuthFailureStage = "configuration";
  try {
    const { clientId, clientSecret } = shopifyAppConfig();
    failureStage = "callback_validation";
    if (!state || !code || !shop || !timestamp)
      throw new Error("Missing OAuth parameters");
    if (Math.abs(Date.now() / 1000 - timestamp) > 10 * 60) {
      throw new Error("Shopify OAuth callback has expired");
    }
    const domain = normalizeShopifyDomain(shop);
    if (!validCallbackHmac(url, clientSecret))
      throw new Error("Invalid Shopify OAuth HMAC");
    failureStage = "attempt_lookup";
    await connectToDatabase();
    const attempt = await StoreConnectionAttemptModel.findOne({
      token_hash: sha256(state),
      status: "pending",
      consumed_at: { $exists: false },
      expires_at: { $gt: new Date() },
    });
    if (!attempt) {
      throw new Error("Invalid or expired Shopify connection attempt");
    }
    matchedAttempt = { id: attempt._id, storeId: attempt.connected_store_id };
    failureStage = "shop_validation";
    if (normalizeShopifyDomain(attempt.normalized_url) !== domain) {
      throw new Error("Shopify callback store does not match requested store");
    }
    failureStage = "token_exchange";
    const tokenResponse = await fetch(
      `https://${domain}/admin/oauth/access_token`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          expiring: "1",
        }),
        cache: "no-store",
      },
    );
    const token = (await tokenResponse
      .json()
      .catch(() => null)) as TokenResponse | null;
    if (!tokenResponse.ok || !token?.access_token) {
      const detail = token?.error_description || token?.error;
      throw new Error(
        detail
          ? `Shopify access-token exchange failed: ${detail}`
          : `Shopify access-token exchange failed (HTTP ${tokenResponse.status})`,
      );
    }
    failureStage = "persistence";
    const now = Date.now();
    const mongoSession = await mongoose.startSession();
    try {
      await mongoSession.withTransaction(async () => {
        // Reauthorization must verify every required remote subscription again.
        await StoreWebhookModel.updateMany(
          { connected_store_id: attempt.connected_store_id },
          { $set: { status: "missing" } },
          { session: mongoSession },
        );
        const credential = await StoreCredentialModel.findOneAndUpdate(
          { connected_store_id: attempt.connected_store_id },
          {
            $set: {
              credential_type: "shopify_offline_access_token",
              access_token: token.access_token,
              ...(token.refresh_token ? { refresh_token: token.refresh_token } : {}),
              scopes: (token.scope || "").split(",").filter(Boolean),
              permissions: "read_write",
              ...(token.expires_in ? { expires_at: new Date(now + token.expires_in * 1000) } : {}),
              ...(token.refresh_token_expires_in ? {
                refresh_token_expires_at: new Date(now + token.refresh_token_expires_in * 1000),
              } : {}),
              rotated_at: new Date(),
            },
            $unset: {
              consumer_key: 1,
              consumer_secret: 1,
              revoked_at: 1,
              ...(!token.refresh_token ? { refresh_token: 1 } : {}),
              ...(!token.expires_in ? { expires_at: 1 } : {}),
              ...(!token.refresh_token_expires_in ? { refresh_token_expires_at: 1 } : {}),
            },
          },
          {
            upsert: true,
            new: true,
            session: mongoSession,
            setDefaultsOnInsert: true,
          },
        );
        await ConnectedStoreModel.updateOne(
          { _id: attempt.connected_store_id },
          {
            $set: {
              credential_id: credential._id,
              normalized_url: `https://${domain}`,
              status: "syncing",
            },
            $unset: { last_error_code: 1, last_error_message: 1 },
          },
          { session: mongoSession },
        );
        const claimed = await StoreConnectionAttemptModel.updateOne(
          { _id: attempt._id, status: "pending" },
          { $set: { status: "credentials_received", consumed_at: new Date() } },
          { session: mongoSession },
        );
        if (claimed.matchedCount !== 1)
          throw new Error("OAuth callback already consumed");
        await enqueueIntegrationJob({
          connectedStoreId: attempt.connected_store_id,
          jobType: "shopify_validate_connection",
          idempotencyKey: `shopify:validate:${attempt.connected_store_id}:${attempt._id}`,
          priority: 100,
          session: mongoSession,
        });
      });
    } finally {
      await mongoSession.endSession();
    }
    await invalidateConnectedStoresCache();
    failureStage = "job_dispatch";
    await dispatchPendingIntegrationJobs(25);
    integrationLog("shopify.oauth_completed", {
      store_id: attempt.connected_store_id.toString(),
    });
    return NextResponse.redirect(adminReturn(request.url, "connected"));
  } catch (error) {
    const failureMessage = callbackFailureMessage(failureStage, error);
    if (matchedAttempt) {
      await Promise.all([
        StoreConnectionAttemptModel.updateOne(
          { _id: matchedAttempt.id, status: "pending" },
          { $set: { status: "denied", consumed_at: new Date() } },
        ),
        ConnectedStoreModel.updateOne(
          { _id: matchedAttempt.storeId, status: "connecting" },
          {
            $set: {
              status: "auth_error",
              last_error_code: `shopify_oauth_${failureStage}_failed`,
              last_error_message: failureMessage,
            },
          },
        ),
      ]).catch(() => undefined);
      await invalidateConnectedStoresCache().catch(() => undefined);
    }
    integrationLog(
      "shopify.oauth_failed",
      {
        stage: failureStage,
        error_name: error instanceof Error ? error.name : "UnknownError",
        error_message:
          error instanceof Error ? error.message : "Unknown OAuth error",
      },
      "error",
    );
    return NextResponse.redirect(adminReturn(request.url, "error"));
  }
}
