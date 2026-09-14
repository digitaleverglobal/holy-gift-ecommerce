import { Worker } from "bullmq";
import { sendEmail } from "@/lib/email/emailService";
import {
  EMAIL_QUEUE_NAME,
  emailQueuePrefix,
  type EmailQueueJobData,
} from "@/queues/emailQueue";
import { createWorkerRedis } from "@/integrations/core/redis";

const connection = createWorkerRedis();
const concurrency = Math.min(
  10,
  Math.max(1, Number(process.env.EMAIL_WORKER_CONCURRENCY || 3)),
);

const worker = new Worker<EmailQueueJobData, void, "send-email">(
  EMAIL_QUEUE_NAME,
  async (job) => {
    const result = await sendEmail({
      to: job.data.to,
      subject: job.data.subject,
      html: job.data.html,
      text: job.data.text,
    });
    if (!result.success) {
      throw new Error(result.error || "Email delivery failed");
    }
  },
  {
    connection,
    prefix: emailQueuePrefix(),
    concurrency,
  },
);

worker.on("failed", (job, error) => {
  console.error("Email queue job failed", {
    job_id: job?.id,
    recipient: job?.data.to,
    attempt: job?.attemptsMade,
    error: error.message,
  });
});

worker.on("error", (error) => {
  console.error("Email worker error", error);
});

const shutdown = async () => {
  await worker.close();
  await connection.quit().catch(() => connection.disconnect());
};

process.once("SIGINT", () => void shutdown());
process.once("SIGTERM", () => void shutdown());

export { worker as emailWorker };
