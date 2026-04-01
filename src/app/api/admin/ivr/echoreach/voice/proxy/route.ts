import type { NextRequest } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getEchoReachToken } from "@/features/admin/ivr/lib/echoReachService";
import { connectToDatabase } from "@/database/db";

const ECHO_REACH_BASE_URL = "https://echoreach.sslwireless.com";

/**
 * GET /api/admin/ivr/echoreach/voice/proxy?url=<voice_file_path>
 * Proxies an EchoReach voice file through the server so the browser can play it
 * without CORS issues or auth requirements.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    const { searchParams } = new URL(request.url);
    const voiceUrl = searchParams.get("url");

    if (!voiceUrl) {
      return new Response("Missing url parameter", { status: 400 });
    }

    // Build absolute URL — EchoReach may return a relative path
    const absoluteUrl = voiceUrl.startsWith("http")
      ? voiceUrl
      : `${ECHO_REACH_BASE_URL}/${voiceUrl.replace(/^\//, "")}`;

    await connectToDatabase();
    const token = await getEchoReachToken();

    const upstream = await fetch(absoluteUrl, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!upstream.ok) {
      return new Response(`Failed to fetch audio: ${upstream.status}`, { status: upstream.status });
    }

    const contentType = upstream.headers.get("content-type") || "audio/wav";
    const body = await upstream.arrayBuffer();

    return new Response(body, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    console.error("EchoReach voice proxy error:", error);
    return new Response("Internal server error", { status: 500 });
  }
}
