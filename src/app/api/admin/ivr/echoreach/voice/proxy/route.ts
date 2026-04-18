import type { NextRequest } from "next/server";
import { getServerAuthSession } from "@/lib/authOptions";
import { AuthorizationError } from "@/lib/errors/custom-errors";
import { getEchoReachToken } from "@/features/admin/ivr/lib/echoReachService";
import { connectToDatabase } from "@/database/db";
<<<<<<< HEAD
=======
import { EchoReachSettingsModel } from "@/features/admin/ivr/schema/echoReachSettings.schema";
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f

const ECHO_REACH_BASE_URL = "https://echoreach.sslwireless.com";

/**
 * GET /api/admin/ivr/echoreach/voice/proxy?url=<voice_file_path>
<<<<<<< HEAD
 * Proxies an EchoReach voice file through the server so the browser can play it
 * without CORS issues or auth requirements.
=======
 *
 * Proxies an EchoReach voice file through the server so the browser can play it
 * without CORS issues. Supports HTTP Range requests so the <audio> element works
 * correctly in all browsers.
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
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
<<<<<<< HEAD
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
=======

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
      console.error(
        `[EchoReach proxy] upstream ${upstream.status} for URL: ${absoluteUrl}`
      );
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
    console.error("[EchoReach voice proxy] error:", error);
    return new Response(
      error instanceof Error ? error.message : "Internal server error",
      { status: 500 }
    );
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
  }
}
