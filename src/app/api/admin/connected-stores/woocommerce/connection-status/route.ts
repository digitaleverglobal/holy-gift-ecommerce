import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/db";
import { ConnectedStoreModel } from "@/features/admin/integrations/schema/connectedStore.schema";
import { StoreConnectionAttemptModel } from "@/features/admin/integrations/schema/storeConnectionAttempt.schema";
import { sha256 } from "@/integrations/core/hash";
import { getServerAuthSession } from "@/lib/authOptions";

export async function GET(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user || session.user.role === "customer") {
    return NextResponse.json({ success: false }, { status: 401 });
  }
  const token = new URL(request.url).searchParams.get("user_id");
  if (!token) return NextResponse.json({ success: false }, { status: 400 });
  await connectToDatabase();
  const attempt = await StoreConnectionAttemptModel.findOne({
    token_hash: sha256(token),
    initiated_by: session.user._id,
  }).lean();
  if (!attempt) return NextResponse.json({ success: false }, { status: 404 });
  const store = await ConnectedStoreModel.findById(attempt.connected_store_id).lean();
  return NextResponse.json({
    success: true,
    data: {
      attempt_status: attempt.status,
      store_status: store?.status,
      connected_store_id: attempt.connected_store_id.toString(),
      error: store?.last_error_message,
    },
  });
}

