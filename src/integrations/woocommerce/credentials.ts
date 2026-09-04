import "server-only";
import { StoreCredentialModel } from "@/features/admin/integrations/schema/storeCredential.schema";

export async function loadWooCredentials(connectedStoreId: string) {
  const credential = await StoreCredentialModel.findOne({
    connected_store_id: connectedStoreId,
    revoked_at: { $exists: false },
  }).select("+consumer_key +consumer_secret");
  if (!credential?.consumer_key || !credential.consumer_secret) {
    throw new Error("WooCommerce credentials are unavailable");
  }
  return {
    consumerKey: credential.consumer_key,
    consumerSecret: credential.consumer_secret,
  };
}
