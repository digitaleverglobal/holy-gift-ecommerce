import { NextRequest } from "next/server";

/**
 * Extract and normalize client IP address from request headers
 * Handles IPv6-mapped IPv4 addresses (::ffff:x.x.x.x)
 *
 * @param request - Next.js request object
 * @returns Normalized IP address string
 */
export function getClientIp(request: NextRequest): string {
  // Try multiple headers in order of reliability
  let ip =
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("cf-connecting-ip")?.trim() || // Cloudflare
    request.headers.get("true-client-ip")?.trim() || // Cloudflare Enterprise
    request.headers.get("x-client-ip")?.trim() ||
    "unknown";

  // Remove IPv6-mapped IPv4 prefix (::ffff:)
  if (ip.startsWith("::ffff:")) {
    ip = ip.substring(7);
  }

  // Remove IPv6 localhost prefix (::1 -> localhost)
  if (ip === "::1") {
    ip = "127.0.0.1";
  }

  return ip;
}

/**
 * Extract user agent from request headers
 *
 * @param request - Next.js request object
 * @returns User agent string
 */
export function getUserAgent(request: NextRequest): string {
  return request.headers.get("user-agent") || "unknown";
}

/**
 * Check if the request is coming from a mobile device
 * based on User-Agent header
 *
 * @param request - Next.js request object
 * @returns true if the device is mobile, false otherwise
 */
export function isMobileDevice(request: NextRequest): boolean {
  const userAgent = request.headers.get("user-agent") || "";

  // Common mobile device indicators in User-Agent
  const mobileRegex = /android|iphone|ipad|ipod|blackberry|windows phone|opera mini|iemobile|mobile/i;

  return mobileRegex.test(userAgent);
}

/**
 * True when the request is NOT from a desktop/laptop computer.
 *
 * A phone or tablet switched to "Desktop site" still sends its real device
 * signals, so this combines three of them:
 *  - User-Agent (plain mobile browsers)
 *  - Sec-CH-UA-Mobile client hint ("?1" on Chromium mobile)
 *  - x-device-touch header, set by the login form when the primary pointer is
 *    coarse (touch). This is what catches iPad / Android "Desktop site" mode,
 *    whose User-Agent says Macintosh/Windows.
 *
 * The touch hint comes from the browser, so it is UX enforcement, not a hard
 * security boundary. The office IP whitelist remains the real control.
 *
 * @param request - Next.js request object
 * @returns true when the device is a phone, tablet or other non-computer device
 */
export function isNonDesktopDevice(request: NextRequest): boolean {
  if (isMobileDevice(request)) return true;
  if (request.headers.get("sec-ch-ua-mobile") === "?1") return true;
  if (request.headers.get("x-device-touch") === "1") return true;
  return false;
}

/**
 * Extract client information (IP and User Agent) from request
 *
 * @param request - Next.js request object
 * @returns Object with ip and userAgent
 */
export function getClientInfo(request: NextRequest): {
  ip: string;
  userAgent: string;
} {
  return {
    ip: getClientIp(request),
    userAgent: getUserAgent(request),
  };
}
