import { Queue } from "bullmq";
import { getQueueRedis, redisNamespace } from "@/integrations/core/redis";

export const EMAIL_QUEUE_NAME = "email-notifications";

export interface EmailQueueJobData {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

declare global {
  // eslint-disable-next-line no-var
  var __emailNotificationQueue:
    | Queue<EmailQueueJobData, void, "send-email">
    | undefined;
}

export function emailQueuePrefix() {
  return `${redisNamespace()}:bullmq`;
}

export function getEmailQueue() {
  if (!global.__emailNotificationQueue) {
    global.__emailNotificationQueue = new Queue<
      EmailQueueJobData,
      void,
      "send-email"
    >(EMAIL_QUEUE_NAME, {
      connection: getQueueRedis(),
      prefix: emailQueuePrefix(),
      defaultJobOptions: {
        attempts: 5,
        backoff: { type: "exponential", delay: 5_000 },
        removeOnComplete: { age: 24 * 60 * 60, count: 5_000 },
        removeOnFail: { age: 30 * 24 * 60 * 60, count: 10_000 },
      },
    });
  }
  return global.__emailNotificationQueue;
}

export async function enqueueEmail(data: EmailQueueJobData) {
  return getEmailQueue().add("send-email", data);
}
