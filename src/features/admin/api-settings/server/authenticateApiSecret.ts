import { connectToDatabase } from "@/database/db";
import { AuthenticationError } from "@/lib/errors/custom-errors";
import { ApiSecretModel } from "../schema/apiSecret.schema";
import { hashApiSecret, readApiSecret } from "./apiSecretCrypto";

export async function authenticateApiSecret(headers: Headers) {
  const secret = readApiSecret(headers);
  await connectToDatabase();
  if (!(await ApiSecretModel.exists({ secretHash: hashApiSecret(secret) }))) {
    throw new AuthenticationError("Missing or invalid API secret");
  }
}
