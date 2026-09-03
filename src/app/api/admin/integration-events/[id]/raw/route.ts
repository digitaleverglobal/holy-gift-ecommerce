import mongoose from "mongoose";
import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { IntegrationEventModel } from "@/features/admin/integrations/schema/integrationEvent.schema";
import { getServerAuthSession } from "@/lib/authOptions";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json({ success: false }, { status: 401 });
  }
  const { id } = await context.params;
  if (!mongoose.isValidObjectId(id)) {
    return NextResponse.json({ success: false }, { status: 400 });
  }
  await connectToDatabase();
  const event = await IntegrationEventModel.findById(id).select(
    "+raw_payload content_type payload_hash",
  );
  if (!event) return NextResponse.json({ success: false }, { status: 404 });
  return new Response(new Uint8Array(event.raw_payload), {
    status: 200,
    headers: {
      "Content-Type": event.content_type || "application/json",
      "Content-Disposition": `attachment; filename="woo-webhook-${event._id}.json"`,
      "X-Content-SHA256": event.payload_hash,
      "Cache-Control": "private, no-store",
    },
  });
}
