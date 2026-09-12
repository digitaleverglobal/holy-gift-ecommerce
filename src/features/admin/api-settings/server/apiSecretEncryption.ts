import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { env } from "@/config";

function encryptionKey() {
  if (!env.NEXTAUTH_SECRET)
    throw new Error("API secret encryption is not configured");
  return createHash("sha256")
    .update("holygift:api-secret:v1:")
    .update(env.NEXTAUTH_SECRET)
    .digest();
}

export function encryptApiSecret(secret: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([
    cipher.update(secret, "utf8"),
    cipher.final(),
  ]);
  return [
    "v1",
    iv.toString("base64"),
    cipher.getAuthTag().toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

export function decryptApiSecret(value: string) {
  try {
    const [version, iv, tag, encrypted, extra] = value.split(":");
    if (version !== "v1" || !iv || !tag || !encrypted || extra)
      throw new Error();
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(iv, "base64"),
    );
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([
      decipher.update(Buffer.from(encrypted, "base64")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new Error("Unable to decrypt this API secret");
  }
}
