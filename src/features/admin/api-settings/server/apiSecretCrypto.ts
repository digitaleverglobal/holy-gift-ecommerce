import { createHash, randomBytes } from "node:crypto";
import {
  AuthenticationError,
  AuthorizationError,
} from "@/lib/errors/custom-errors";

export function requireSuperAdmin(role?: string) {
  if (role !== "superadmin")
    throw new AuthorizationError("Super Admin access required");
}

export function hashApiSecret(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}

export function generateApiSecret() {
  const secret = `hg_${randomBytes(32).toString("hex")}`;
  return { secret, secretHash: hashApiSecret(secret) };
}

export function readApiSecret(headers: Headers) {
  const match = /^Bearer (hg_[a-f0-9]{64})$/i.exec(
    headers.get("authorization") || "",
  );
  if (!match) throw new AuthenticationError("Missing or invalid API secret");
  return match[1];
}
