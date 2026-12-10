import type { NextRequest } from "next/server";

export async function checkOfficeIpAccess(ipAddress: string): Promise<{
  allowed: boolean;
  hasWhitelist: boolean;
  reason?: string;
}> {
  try {
    // Use fetch to call our API instead of direct database access
    // This avoids Node.js dependencies in Edge Runtime
    const baseUrl = process.env.NEXTAUTH_URL || "https://kafelamart.com";
    const response = await fetch(
      `${baseUrl}/api/admin/office-ip/check?ip=${encodeURIComponent(
        ipAddress,
      )}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    if (!response.ok) {
      throw new Error(`IP check API failed: ${response.status}`);
    }

    const result = await response.json();
    return result;
  } catch (error) {
    console.error("Error checking office IP access:", error);

    // On error, allow access to prevent admin lockout
    // In production, you might want to handle this differently
    return {
      allowed: true,
      hasWhitelist: false,
      reason: "Error checking IP whitelist - allowing access",
    };
  }
}

export function getClientIp(request: NextRequest): string {
  // Try to get real IP from various headers
  const forwardedFor = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");
  const cfConnectingIp = request.headers.get("cf-connecting-ip");

  if (forwardedFor) {
    // x-forwarded-for can contain multiple IPs, the first one is the original client
    return forwardedFor.split(",")[0].trim();
  }

  if (realIp) {
    return realIp.trim();
  }

  if (cfConnectingIp) {
    return cfConnectingIp.trim();
  }

  // Fallback to localhost (for development)
  return "127.0.0.1";
}
