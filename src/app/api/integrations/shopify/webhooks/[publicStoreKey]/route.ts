import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  MAX_SHOPIFY_WEBHOOK_BYTES,
  receiveShopifyWebhook,
} from "@/integrations/shopify/webhookReceiver";

export async function POST(
  request: Request,
  context: { params: Promise<{ publicStoreKey: string }> },
) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_SHOPIFY_WEBHOOK_BYTES) {
    return NextResponse.json({ success: false }, { status: 413 });
  }
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > MAX_SHOPIFY_WEBHOOK_BYTES) {
    return NextResponse.json({ success: false }, { status: 413 });
  }
  const { publicStoreKey } = await context.params;
  await connectToDatabase();
  const result = await receiveShopifyWebhook({
    publicStoreKey,
    rawPayload: bytes,
    headers: request.headers,
  });
  return NextResponse.json(
    { success: result.accepted, event_id: result.eventId?.toString() },
    { status: result.status },
  );
}
