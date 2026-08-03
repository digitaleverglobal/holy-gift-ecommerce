import type { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors/error-handler";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { connectToDatabase } from "@/database/db";
import { getEchoReachVoiceList } from "@/features/admin/ivr/lib/echoReachService";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

/**
 * GET /api/admin/ivr/echoreach/voice/list
 * Fetch voice studio list from EchoReach
 */
export async function GET(_request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return empty data if active
    if (await isSafeModeActive()) {
      return Response.json({ success: true, data: [] });
    }

    await connectToDatabase();

    const voices = await getEchoReachVoiceList();

    // Ensure all voice_file URLs are full URLs
    const voicesWithFullUrls = voices.map((voice) => ({
      ...voice,
      voice_file: voice.voice_file.startsWith("http")
        ? voice.voice_file
        : `https://echoreach.sslwireless.com/storage/${voice.voice_file.replace(/^\//, "")}`,
    }));

    return Response.json({ success: true, data: voicesWithFullUrls });
  } catch (error) {
    return handleApiError(error);
  }
}
