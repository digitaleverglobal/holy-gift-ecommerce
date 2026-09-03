import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import {
  MAX_WOO_WEBHOOK_BYTES,
  receiveWooWebhook,
} from "@/integrations/woocommerce/webhookReceiver";
import {
  integrationErrorContext,
  integrationLog,
} from "@/integrations/core/logger";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  context: { params: Promise<{ publicStoreKey: string }> },
) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_WOO_WEBHOOK_BYTES) {
    return NextResponse.json({ success: false }, { status: 413 });
  }
  const rawPayload = Buffer.from(await request.arrayBuffer());
  if (rawPayload.length > MAX_WOO_WEBHOOK_BYTES) {
    return NextResponse.json({ success: false }, { status: 413 });
  }

  try {
    const { publicStoreKey } = await context.params;
    await connectToDatabase();
    const result = await receiveWooWebhook({
      publicStoreKey,
      rawPayload,
      headers: request.headers,
    });
    if (!result.accepted) {
      return NextResponse.json({ success: false }, { status: result.status });
    }
    return NextResponse.json({ success: true }, { status: 202 });
  } catch (error) {
    integrationLog(
      "woocommerce.webhook_route_failed",
      integrationErrorContext(error),
      "error",
    );
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
