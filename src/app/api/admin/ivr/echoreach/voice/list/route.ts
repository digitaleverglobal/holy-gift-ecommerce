import type { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { getEchoReachVoiceList } from "@/features/admin/ivr/lib/echoReachService";

/**
 * GET /api/admin/ivr/echoreach/voice/list
 * Fetch voice studio list from EchoReach
 */
export async function GET(_request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    await connectToDatabase();

    const voices = await getEchoReachVoiceList();

    return Response.json({ success: true, data: voices });
  } catch (error) {
    return handleApiError(error);
  }
}
