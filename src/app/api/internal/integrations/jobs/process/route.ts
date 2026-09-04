import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { dispatchPendingIntegrationJobs } from "@/integrations/core/jobQueue";

export const runtime = "nodejs";

function authorized(request: Request) {
  const configured = process.env.INTEGRATION_WORKER_SECRET;
  const received = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!configured || !received) return false;
  const expectedBuffer = Buffer.from(configured);
  const receivedBuffer = Buffer.from(received);
  return (
    expectedBuffer.length === receivedBuffer.length &&
    timingSafeEqual(expectedBuffer, receivedBuffer)
  );
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ success: false }, { status: 401 });
  }
  await connectToDatabase();
  const requestedLimit = Number(new URL(request.url).searchParams.get("limit") || 100);
  const published = await dispatchPendingIntegrationJobs(requestedLimit);
  return NextResponse.json({ success: true, data: { published } });
}
