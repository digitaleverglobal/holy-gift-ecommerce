import IORedis from "ioredis";
import { redisNamespace } from "@/integrations/core/redis";
import type { AdminNotification } from "../types/notification.types";

// Per-site channel, like the queues: two sites on one Redis must not see each
// other's admin notifications. Unchanged ("holy-gift:...") unless REDIS_NAMESPACE is set.
const CHANNEL = `${redisNamespace()}:admin-notifications`;
type Listener = (notification: AdminNotification) => void;

declare global {
  // eslint-disable-next-line no-var
  var __notificationListeners: Set<Listener> | undefined;
  // eslint-disable-next-line no-var
  var __notificationSubscriber: IORedis | undefined;
}

function listeners() {
  global.__notificationListeners ||= new Set<Listener>();
  return global.__notificationListeners;
}

function emit(notification: AdminNotification) {
  listeners().forEach((listener) => listener(notification));
}

async function ensureSubscriber() {
  if (!process.env.REDIS_URL || global.__notificationSubscriber) return;

  const subscriber = new IORedis(process.env.REDIS_URL, {
    maxRetriesPerRequest: 1,
    enableReadyCheck: true,
    connectionName: "holy-gift-notification-subscriber",
  });
  global.__notificationSubscriber = subscriber;

  subscriber.on("message", (_channel, payload) => {
    try {
      emit(JSON.parse(payload) as AdminNotification);
    } catch (error) {
      console.error("Invalid notification Pub/Sub payload", error);
    }
  });
  subscriber.on("error", (error) => {
    console.error("Notification Redis subscriber error", error);
  });
  await subscriber.subscribe(CHANNEL);
}

export async function subscribeToNotifications(listener: Listener) {
  listeners().add(listener);
  try {
    await ensureSubscriber();
  } catch (error) {
    // The local listener still provides real-time updates on a single instance.
    console.error(
      "Notification subscriber unavailable; using local delivery",
      error,
    );
  }
  return () => listeners().delete(listener);
}

export async function publishNotification(notification: AdminNotification) {
  if (!process.env.REDIS_URL) {
    emit(notification);
    return;
  }

  let publisher: IORedis | undefined;
  try {
    publisher = new IORedis(process.env.REDIS_URL, {
      maxRetriesPerRequest: 1,
      enableReadyCheck: true,
      connectionName: "holy-gift-notification-publisher",
    });
    await publisher.publish(CHANNEL, JSON.stringify(notification));
  } catch (error) {
    console.error("Notification publish failed; using local delivery", error);
    emit(notification);
  } finally {
    publisher?.disconnect();
  }
}
