import type { NextRequest } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getEchoReachToken } from "@/features/admin/ivr/lib/echoReachService";
import { connectToDatabase } from "@/database/db";
import { EchoReachSettingsModel } from "@/features/admin/ivr/schema/echoReachSettings.schema";
import { isSafeModeActive } from "@/lib/security/safeModeCheck";

const ECHO_REACH_BASE_URL = "https://echoreach.sslwireless.com";

/**
 * GET /api/admin/ivr/echoreach/voice/proxy?url=<voice_file_path>
 *
 * Proxies an EchoReach voice file through the server so the browser can play it
 * without CORS issues. Supports HTTP Range requests so the <audio> element works
 * correctly in all browsers.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user) throw new AuthorizationError("Unauthorized");

    // Safe mode check - return error if active
    if (await isSafeModeActive()) {
      return new Response("Safe mode is active - voice files are disabled", {
        status: 403,
      });
    }

    const { searchParams } = new URL(request.url);
    const voiceUrl = searchParams.get("url");

    if (!voiceUrl) {
      return new Response("Missing url parameter", { status: 400 });
    }

    // Build absolute URL — EchoReach may return a relative path
    // Relative paths should include /storage/ prefix
    const absoluteUrl = voiceUrl.startsWith("http")
      ? voiceUrl
      : voiceUrl.startsWith("/storage/")
        ? `${ECHO_REACH_BASE_URL}${voiceUrl}`
        : `${ECHO_REACH_BASE_URL}/storage/${voiceUrl.replace(/^\//, "")}`;

    await connectToDatabase();

    // Forward browser Range header so the audio element can seek / stream
    const rangeHeader = request.headers.get("range");

    const fetchWithToken = async (token: string) => {
      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
      };
      if (rangeHeader) headers["Range"] = rangeHeader;
      return fetch(absoluteUrl, { headers });
    };

    let token = await getEchoReachToken();
    let upstream = await fetchWithToken(token);

    // If EchoReach returns 401 the cached token is stale — invalidate and retry once
    if (upstream.status === 401) {
      await EchoReachSettingsModel.findOneAndUpdate(
        {},
        { token: null, token_expires_at: null },
        { sort: { createdAt: -1 } }
      );
      token = await getEchoReachToken();
      upstream = await fetchWithToken(token);
    }

    if (!upstream.ok && upstream.status !== 206) {
      return new Response(`Failed to fetch audio: ${upstream.status}`, {
        status: upstream.status,
      });
    }

    const body = await upstream.arrayBuffer();
    const contentType =
      upstream.headers.get("content-type") || "audio/wav";

    // Build response headers — include range-related headers so browsers
    // can play, seek, and determine audio duration correctly.
    const responseHeaders: Record<string, string> = {
      "Content-Type": contentType,
      "Accept-Ranges": "bytes",
      "Content-Length": String(body.byteLength),
      "Cache-Control": "private, max-age=3600",
    };

    const contentRange = upstream.headers.get("content-range");
    if (contentRange) responseHeaders["Content-Range"] = contentRange;

    // Use 206 when the upstream responded with partial content (range request)
    const status = upstream.status === 206 ? 206 : 200;

    return new Response(body, { status, headers: responseHeaders });
  } catch (error) {
    return new Response(
      error instanceof Error ? error.message : "Internal server error",
      { status: 500 }
    );
  }
}
