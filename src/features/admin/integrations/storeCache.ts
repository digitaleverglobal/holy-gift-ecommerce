import {
  deleteCachedKeys,
  getCachedJson,
  setCachedJson,
} from "@/integrations/core/cache";
import { redisNamespace } from "@/integrations/core/redis";

function connectedStoresCacheKey() {
  return `${redisNamespace()}:cache:connected-stores:v1`;
}

export function getCachedConnectedStores<T>() {
  return getCachedJson<T>(connectedStoresCacheKey());
}

export function cacheConnectedStores(value: unknown) {
  return setCachedJson(connectedStoresCacheKey(), value, 30);
}

export function invalidateConnectedStoresCache() {
  return deleteCachedKeys(connectedStoresCacheKey());
}
