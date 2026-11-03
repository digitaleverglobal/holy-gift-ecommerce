import IORedis, { type RedisOptions } from "ioredis";

declare global {
  // eslint-disable-next-line no-var
  var __commerceRedisCache: IORedis | undefined;
  // eslint-disable-next-line no-var
  var __commerceRedisQueue: IORedis | undefined;
}

function queueRedisUrl() {
  const value = process.env.REDIS_URL;
  if (!value) throw new Error("REDIS_URL is not configured");
  return value;
}

const DEFAULT_REDIS_NAMESPACE = "holy-gift";

/**
 * Prefix for every Redis key, BullMQ queue and pub/sub channel of this site.
 * Set REDIS_NAMESPACE in the server env file when two sites share one Redis.
 * The web process and the standalone worker read the same env files, so they
 * agree; never derive it from NODE_ENV (Next.js forces its own value in dev).
 *
 * Changing it on a running site orphans queued jobs under the old prefix:
 * drain the queues first (queue depth 0).
 */
export function redisNamespace(
  value: string | undefined = process.env.REDIS_NAMESPACE,
) {
  const namespace = value?.trim() || DEFAULT_REDIS_NAMESPACE;
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(namespace)) {
    throw new Error(
      `REDIS_NAMESPACE "${namespace}" may only contain letters, digits, "-" and "_"`,
    );
  }
  return namespace;
}

function options(
  maxRetriesPerRequest: number | null,
  connectionName: string,
  enableOfflineQueue: boolean,
): RedisOptions {
  return {
    maxRetriesPerRequest,
    enableReadyCheck: true,
    enableOfflineQueue,
    connectionName,
  };
}

function logRedisErrors(client: IORedis, purpose: string) {
  client.on("error", (error) => {
    console.error(`Redis ${purpose} connection error`, error);
  });
  return client;
}

export function getCacheRedis() {
  if (global.__commerceRedisCache?.status === "end") {
    global.__commerceRedisCache = undefined;
  }
  if (!global.__commerceRedisCache) {
    global.__commerceRedisCache = logRedisErrors(
      new IORedis(
        queueRedisUrl(),
        // Cache commands may arrive before the initial connection is ready.
        // Queue that short startup window; maxRetriesPerRequest still ensures
        // Redis outages fall back to MongoDB instead of hanging indefinitely.
        options(1, "holy-gift-commerce-cache", true),
      ),
      "cache",
    );
  }
  return global.__commerceRedisCache;
}

export function getQueueRedis() {
  if (global.__commerceRedisQueue?.status === "end") {
    global.__commerceRedisQueue = undefined;
  }
  if (!global.__commerceRedisQueue) {
    // API producers fail quickly; the Mongo outbox will publish again later.
    global.__commerceRedisQueue = logRedisErrors(
      new IORedis(
        queueRedisUrl(),
        options(1, "holy-gift-commerce-queue-producer", true),
      ),
      "queue producer",
    );
  }
  return global.__commerceRedisQueue;
}

export function createWorkerRedis() {
  return logRedisErrors(
    new IORedis(
      queueRedisUrl(),
      options(null, "holy-gift-commerce-worker", true),
    ),
    "worker",
  );
}

export async function closeSharedRedisConnections() {
  const connections = [
    global.__commerceRedisCache,
    global.__commerceRedisQueue,
  ].filter((connection): connection is IORedis => Boolean(connection));
  global.__commerceRedisCache = undefined;
  global.__commerceRedisQueue = undefined;
  await Promise.all(
    connections.map(async (connection) => {
      if (connection.status === "end") return;
      await connection.quit().catch(() => connection.disconnect());
    }),
  );
}
