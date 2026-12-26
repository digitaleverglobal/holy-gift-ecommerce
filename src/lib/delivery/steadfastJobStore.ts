import mongoose, { Schema } from "mongoose";

// Stored in MongoDB (not process memory) so any server instance can answer
// progress requests, and jobs survive a restart of the instance that started them.

export type SteadfastJobStatus = "pending" | "processing" | "completed" | "failed";

export interface SteadfastJobState {
  jobId: string;
  status: SteadfastJobStatus;
  progress: number;
  total: number;
  currentInvoice?: string;
  summary?: { total: number; success: number; failed: number; skipped: number };
  results?: { success: any[]; failed: any[]; skipped: any[] };
  error?: string;
  updatedAt?: Date;
}

const JOB_RETENTION_MS = 60 * 60 * 1000; // keep finished jobs for 1 hour
// A job that stops reporting for this long was interrupted (instance restart/crash).
const STALE_JOB_MS = 15 * 60 * 1000;

const SteadfastJobSchema = new Schema(
  {
    jobId: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending",
    },
    progress: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    currentInvoice: { type: String },
    summary: { type: Schema.Types.Mixed },
    results: { type: Schema.Types.Mixed },
    error: { type: String },
    expiresAt: { type: Date, default: () => new Date(Date.now() + JOB_RETENTION_MS) },
  },
  { timestamps: true },
);

// MongoDB removes documents once expiresAt has passed.
SteadfastJobSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const SteadfastJobModel =
  (mongoose.models.SteadfastBulkJob as mongoose.Model<any>) ||
  mongoose.model("SteadfastBulkJob", SteadfastJobSchema);

export async function createJob(jobId: string, total: number): Promise<void> {
  await SteadfastJobModel.create({ jobId, status: "pending", progress: 0, total });
}

export async function updateJob(
  jobId: string,
  updates: Partial<Omit<SteadfastJobState, "jobId" | "updatedAt">>,
): Promise<void> {
  await SteadfastJobModel.updateOne(
    { jobId },
    {
      $set: {
        ...updates,
        // refresh retention while the job is still active
        expiresAt: new Date(Date.now() + JOB_RETENTION_MS),
      },
    },
  );
}

/** Returns the job, or null if unknown/expired. Marks silent jobs as failed. */
export async function getJob(jobId: string): Promise<SteadfastJobState | null> {
  const doc = (await SteadfastJobModel.findOne({ jobId }).lean()) as any;
  if (!doc) return null;

  const job: SteadfastJobState = {
    jobId: doc.jobId,
    status: doc.status,
    progress: doc.progress ?? 0,
    total: doc.total ?? 0,
    currentInvoice: doc.currentInvoice,
    summary: doc.summary,
    results: doc.results,
    error: doc.error,
    updatedAt: doc.updatedAt,
  };

  const active = job.status === "pending" || job.status === "processing";
  const lastSeen = doc.updatedAt ? new Date(doc.updatedAt).getTime() : 0;
  if (active && Date.now() - lastSeen > STALE_JOB_MS) {
    job.status = "failed";
    job.error = "The job stopped responding (the server may have restarted). Check the orders page and retry the remaining orders.";
    await updateJob(jobId, { status: "failed", error: job.error });
  }
  return job;
}
