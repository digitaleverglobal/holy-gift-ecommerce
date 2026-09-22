import { FraudCheckResult } from "@/features/admin/courier-credentials/types/courier-credential.types";

// Per-HTTP-call timeout for courier login/check requests. This used to be
// 30s, which meant a single slow/unresponsive courier (most often Steadfast,
// whose "login" scrapes an HTML page) could stall the order-details page for
// up to ~30-60s (login + check, each with its own 30s budget). 8s is enough
// for a healthy courier API to respond while keeping worst-case page load
// bounded.
export const COURIER_HTTP_TIMEOUT_MS = 8000;

export interface CourierAuthService {
  login(): Promise<{ accessToken: string; expiresAt?: Date }>;
  check(phone: string): Promise<FraudCheckResult>;
  refreshAuthIfNeeded(): Promise<boolean>;
  isAuthenticated(): boolean;
}

export interface NormalizedFraudCheck {
  source: string;
  total: number | null;
  success: number | null;
  failed: number | null;
  risk: "low" | "high" | null;
  error?: string;
}

export interface CookieJar {
  setCookie(cookie: string): void;
  getCookieHeader(): string;
  getAll(): Record<string, string>;
}

export class SimpleCookieJar implements CookieJar {
  private cookies: Map<string, string> = new Map();

  setCookie(cookie: string): void {
    const parts = cookie.split(";").map((c) => c.trim());
    const mainPart = parts[0];
    const [name, ...valueParts] = mainPart.split("=");
    const value = valueParts.join("=");

    if (name && value) {
      // Don't decode - keep as-is for sending back
      this.cookies.set(name, value);
    }
  }

  getCookieHeader(): string {
    return Array.from(this.cookies.entries())
      .map(([name, value]) => `${name}=${value}`)
      .join("; ");
  }

  getAll(): Record<string, string> {
    return Object.fromEntries(this.cookies);
  }

  clear(): void {
    this.cookies.clear();
  }
}

export function extractCSRFToken(html: string): string | null {
  // Try meta tag with csrf-token name
  const metaMatch = html.match(/<meta\s+name=["']csrf-token["']\s+content=["']([^"']+)["']/i);
  if (metaMatch && metaMatch[1]) {
    return metaMatch[1];
  }

  // Try meta tag with content first (attribute order variation)
  const metaMatch2 = html.match(/<meta\s+content=["']([^"']+)["']\s+name=["']csrf-token["']/i);
  if (metaMatch2 && metaMatch2[1]) {
    return metaMatch2[1];
  }

  // Try input hidden with _token name (Laravel default)
  const inputMatch = html.match(/<input\s+[^>]*name=["']_token["'][^>]*value=["']([^"']+)["']/i);
  if (inputMatch && inputMatch[1]) {
    return inputMatch[1];
  }

  // Try input hidden with value first
  const inputMatch2 = html.match(/<input\s+[^>]*value=["']([^"']+)["'][^>]*name=["']_token["']/i);
  if (inputMatch2 && inputMatch2[1]) {
    return inputMatch2[1];
  }

  // Try _token without quotes (more permissive)
  const inputMatch3 = html.match(/<input[^>]*name=["']_token["'][^>]*>/i);
  if (inputMatch3) {
    const valueMatch = inputMatch3[0].match(/value=["']([^"']+)["']/i);
    if (valueMatch && valueMatch[1]) {
      return valueMatch[1];
    }
  }

  // Try XSRF-TOKEN in meta tags (Angular/Laravel sometimes uses this)
  const xsrfMetaMatch = html.match(/<meta\s+name=["']x-csrf-token["']\s+content=["']([^"']+)["']/i);
  if (xsrfMetaMatch && xsrfMetaMatch[1]) {
    return xsrfMetaMatch[1];
  }

  // Look for XSRF-TOKEN in JavaScript variables
  const jsPatterns = [
    /"xsrfToken":"([^"]+)"/i,
    /"XSRF-TOKEN":"([^"]+)"/i,
    /xsrfToken\s*[:=]\s*["']([^"']+)["']/i,
    /"csrfToken":"([^"]+)"/i,
    /"csrf-token":"([^"]+)"/i,
  ];

  for (const pattern of jsPatterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }

  return null;
}

export function getXSRFTokenFromCookies(cookies: Record<string, string>): string | null {
  // Try XSRF-TOKEN cookie (Angular/Laravel) - case insensitive
  const xsrfKey = Object.keys(cookies).find(k => k.toLowerCase() === "xsrf-token");
  if (xsrfKey && cookies[xsrfKey]) {
    try {
      // Laravel URL-encodes the base64 token
      return decodeURIComponent(cookies[xsrfKey]);
    } catch {
      return cookies[xsrfKey];
    }
  }

  // Try _token cookie
  if (cookies["_token"]) {
    return cookies["_token"];
  }

  // Try csrf_token cookie
  if (cookies["csrf_token"]) {
    return cookies["csrf_token"];
  }

  // Try X-CSRF-TOKEN cookie
  const xCsrfKey = Object.keys(cookies).find(k => k.toLowerCase() === "x-csrf-token");
  if (xCsrfKey && cookies[xCsrfKey]) {
    return cookies[xCsrfKey];
  }

  return null;
}

export function isHTMLResponse(content: string): boolean {
  const trimmed = content.trim().toLowerCase();
  return trimmed.startsWith("<!doctype html") || trimmed.startsWith("<html");
}
