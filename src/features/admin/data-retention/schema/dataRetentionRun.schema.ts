import mongoose, { Schema, Types } from "mongoose";

export type DataRetentionRunStatus =
  | "awaiting_backup"
  | "backup_ready"
  | "running"
  | "completed"
  | "failed"
  | "cancelled";

/**
 * One masteradmin data cleanup. Kept forever as the record of who deleted
 * what; the cleanup never deletes these.
 */
export interface IDataRetentionRun {
  _id: Types.ObjectId;
  months: number;
  /** Records created before this are candidates */
  cutoff: Date;
  status: DataRetentionRunStatus;
  created_by: Types.ObjectId;
  created_by_email?: string;
  backup_started_at?: Date;
  backup_completed_at?: Date;
  /** The finished backup on the server's disk (gzipped JSON lines) */
  backup_file?: string;
  backup_size?: number;
  /** Set when the file was streamed to the browser to the last byte */
  backup_downloaded_at?: Date;
  /** Why the last backup attempt stopped, if it did */
  backup_error?: string;
  /** Records written to the backup, keyed by target/child key */
  backup_counts?: Record<string, number>;
  /** Records deleted so far, keyed by target/child key */
  deleted_counts?: Record<string, number>;
  current_target?: string;
  started_at?: Date;
  finished_at?: Date;
  /** Updated every batch; a stale heartbeat means the run was interrupted */
  heartbeat_at?: Date;
  error?: string;
  createdAt: Date;
  updatedAt: Date;
}

const dataRetentionRunSchema = new Schema<IDataRetentionRun>(
  {
    months: { type: Number, required: true },
    cutoff: { type: Date, required: true },
    status: {
      type: String,
      enum: ["awaiting_backup", "backup_ready", "running", "completed", "failed", "cancelled"],
      default: "awaiting_backup",
      index: true,
    },
    created_by: { type: Schema.Types.ObjectId, ref: "Admins", required: true },
    created_by_email: { type: String },
    backup_started_at: { type: Date },
    backup_completed_at: { type: Date },
    backup_file: { type: String },
    backup_size: { type: Number },
    backup_downloaded_at: { type: Date },
    backup_error: { type: String },
    backup_counts: { type: Schema.Types.Mixed, default: {} },
    deleted_counts: { type: Schema.Types.Mixed, default: {} },
    current_target: { type: String },
    started_at: { type: Date },
    finished_at: { type: Date },
    heartbeat_at: { type: Date },
    error: { type: String },
  },
  { timestamps: true },
);

dataRetentionRunSchema.index({ createdAt: -1 });

export const DataRetentionRunModel =
  (mongoose.models.DataRetentionRun as mongoose.Model<IDataRetentionRun>) ||
  mongoose.model<IDataRetentionRun>("DataRetentionRun", dataRetentionRunSchema);
