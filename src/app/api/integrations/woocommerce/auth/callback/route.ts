import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { z } from "zod";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { StoreConnectionAttemptModel } from "@/features/admin/integrations/schema/storeConnectionAttempt.schema";
import { StoreWebhookModel } from "@/features/admin/integrations/schema/storeWebhook.schema";
import { StoreCredentialModel } from "@/features/admin/integrations/schema/storeCredential.schema";
import { sha256 } from "@/integrations/core/hash";
import { integrationLog } from "@/integrations/core/logger";
import {
  dispatchPendingIntegrationJobs,
  enqueueIntegrationJob,
} from "@/integrations/core/jobQueue";
import { invalidateConnectedStoresCache } from "@/features/admin/integrations/storeCache";

const callbackSchema = z.object({
  key_id: z.union([z.number(), z.string()]).transform(String),
  user_id: z.union([z.number(), z.string()]).transform(String),
  consumer_key: z.string().min(10),
  consumer_secret: z.string().min(10),
  key_permissions: z.literal("read_write"),
});

export async function POST(request: Request) {
  let processingStage = "request_validation";
  let matchedAttempt:
    | { id: mongoose.Types.ObjectId; storeId: mongoose.Types.ObjectId }
    | undefined;
  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 64 * 1024) {
      return NextResponse.json({ success: false }, { status: 413 });
    }
    const rawBody = await request.text();
    if (Buffer.byteLength(rawBody) > 64 * 1024) {
      return NextResponse.json({ success: false }, { status: 413 });
    }
    const payload = callbackSchema.parse(JSON.parse(rawBody));
    integrationLog("woocommerce.auth_callback_received", {
      payload_bytes: Buffer.byteLength(rawBody),
    });
    processingStage = "database_connection";
    await connectToDatabase();

    processingStage = "connection_attempt_lookup";
    const attempt = await StoreConnectionAttemptModel.findOne({
      token_hash: sha256(payload.user_id),
      status: "pending",
      consumed_at: { $exists: false },
      expires_at: { $gt: new Date() },
    });
    if (!attempt) {
      integrationLog(
        "woocommerce.auth_callback_rejected",
        { reason: "invalid_or_expired_attempt" },
        "warn",
      );
      return NextResponse.json(
        { success: false, message: "Invalid or expired connection" },
        { status: 400 },
      );
    }
    matchedAttempt = { id: attempt._id, storeId: attempt.connected_store_id };
    integrationLog("woocommerce.auth_attempt_matched", {
      store_id: attempt.connected_store_id.toString(),
      connection_attempt_id: attempt._id.toString(),
    });

    processingStage = "credential_persistence";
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
              credential_type: "woocommerce_oauth1",
              consumer_key: payload.consumer_key,
              consumer_secret: payload.consumer_secret,
              external_key_id: payload.key_id,
              permissions: payload.key_permissions,
              rotated_at: new Date(),
            },
            $unset: { revoked_at: 1 },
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
            $set: { credential_id: credential._id, status: "syncing" },
            $unset: { last_error_code: 1, last_error_message: 1 },
          },
          { session: mongoSession },
        );
        const claimResult = await StoreConnectionAttemptModel.updateOne(
          { _id: attempt._id, status: "pending" },
          {
            $set: {
              status: "credentials_received",
              consumed_at: new Date(),
            },
          },
          { session: mongoSession },
        );
        if (claimResult.matchedCount !== 1) {
          throw new Error("Connection callback has already been consumed");
        }
        await enqueueIntegrationJob({
          connectedStoreId: attempt.connected_store_id,
          jobType: "woocommerce_validate_connection",
          idempotencyKey: `woo:validate:${attempt.connected_store_id}:${attempt._id}`,
          priority: 100,
          session: mongoSession,
        });
      });
    } finally {
      await mongoSession.endSession();
    }
    processingStage = "job_dispatch";
    await invalidateConnectedStoresCache();
    const publishedJobs = await dispatchPendingIntegrationJobs(25);
    integrationLog("woocommerce.auth_callback_completed", {
      store_id: attempt.connected_store_id.toString(),
      connection_attempt_id: attempt._id.toString(),
      published_jobs: publishedJobs.length,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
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
              last_error_code: "woocommerce_auth_callback_failed",
              last_error_message:
                "WooCommerce authorization could not be completed. Verify the public callback URL and reconnect.",
            },
          },
        ),
      ]).catch(() => undefined);
      await invalidateConnectedStoresCache().catch(() => undefined);
    }
    // Do not log the credential-bearing request or parser details.
    integrationLog(
      "woocommerce.auth_callback_failed",
      {
        stage: processingStage,
        error_name: error instanceof Error ? error.name : "UnknownError",
      },
      "error",
    );
    // Never echo credential-bearing input or parser details.
    return NextResponse.json(
      { success: false, message: "Invalid authorization callback" },
      { status: 400 },
    );
  }
}
