import { getCacheRedis } from "./redis";

export async function getCachedJson<T>(key: string): Promise<T | null> {
  try {
    const value = await getCacheRedis().get(key);
    return value ? (JSON.parse(value) as T) : null;
  } catch (error) {
    console.warn("Redis cache read failed", error);
    return null;
  }
}

export async function setCachedJson(
  key: string,
  value: unknown,
  ttlSeconds: number,
) {
  try {
    await getCacheRedis().set(key, JSON.stringify(value), "EX", ttlSeconds);
  } catch (error) {
    console.warn("Redis cache write failed", error);
  }
}

export async function deleteCachedKeys(...keys: string[]) {
  if (!keys.length) return;
  try {
    await getCacheRedis().del(...keys);
  } catch (error) {
    console.warn("Redis cache invalidation failed", error);
  }
}
