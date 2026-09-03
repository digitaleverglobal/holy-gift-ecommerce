import "server-only";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

function isBlockedIpv4(address: string): boolean {
  const parts = address.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part))) return true;
  const [a, b] = parts;
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isBlockedIpv6(address: string): boolean {
  const value = address.toLowerCase().split("%")[0];
  if (value === "::" || value === "::1") return true;
  if (value.startsWith("fc") || value.startsWith("fd") || value.startsWith("fe8") || value.startsWith("fe9") || value.startsWith("fea") || value.startsWith("feb")) return true;
  if (value.startsWith("2001:db8:")) return true;
  if (value.startsWith("::ffff:")) {
    const mapped = value.slice(7);
    return isIP(mapped) === 4 ? isBlockedIpv4(mapped) : true;
  }
  return false;
}

export function normalizeStoreUrl(input: string): string {
  const candidate = input.trim();
  const url = new URL(candidate.includes("://") ? candidate : `https://${candidate}`);
  if (url.protocol !== "https:") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("WooCommerce store URL must use HTTPS");
    }
    if (url.protocol !== "http:") throw new Error("Unsupported store URL protocol");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("Store URL cannot contain credentials, query parameters, or fragments");
  }
  if (url.pathname !== "/" && url.pathname !== "") {
    throw new Error("Enter the WooCommerce site origin, without an additional path");
  }
  url.pathname = "";
  return url.origin.toLowerCase();
}

export async function assertSafePublicStoreUrl(input: string): Promise<string> {
  const normalized = normalizeStoreUrl(input);
  const url = new URL(normalized);
  if (url.hostname === "localhost" || url.hostname.endsWith(".localhost")) {
    throw new Error("Local store addresses are not allowed");
  }
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length) throw new Error("Store hostname did not resolve");
  for (const { address, family } of addresses) {
    if (
      (family === 4 && isBlockedIpv4(address)) ||
      (family === 6 && isBlockedIpv6(address))
    ) {
      throw new Error("Store hostname resolves to a private or reserved address");
    }
  }
  return normalized;
}

