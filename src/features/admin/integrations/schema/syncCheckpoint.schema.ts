import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ISyncCheckpoint extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  resource_type: "products" | "orders";
  sync_type: "full" | "incremental";
  generation?: string;
  page: number;
  total_pages?: number;
  updated_since?: Date;
  cutoff_at?: Date;
  status: "pending" | "running" | "complete" | "failed";
  records_read: number;
  records_created: number;
  records_updated: number;
  records_failed: number;
  started_at?: Date;
  completed_at?: Date;
}

const syncCheckpointSchema = new Schema<ISyncCheckpoint>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    resource_type: { type: String, enum: ["products", "orders"], required: true },
    sync_type: { type: String, enum: ["full", "incremental"], required: true },
    generation: String,
    page: { type: Number, default: 1 },
    total_pages: Number,
    updated_since: Date,
    cutoff_at: Date,
    status: {
      type: String,
      enum: ["pending", "running", "complete", "failed"],
      default: "pending",
    },
    records_read: { type: Number, default: 0 },
    records_created: { type: Number, default: 0 },
    records_updated: { type: Number, default: 0 },
    records_failed: { type: Number, default: 0 },
    started_at: Date,
    completed_at: Date,
  },
  { timestamps: true },
);

syncCheckpointSchema.index(
  { connected_store_id: 1, resource_type: 1, sync_type: 1 },
  { unique: true },
);

export const SyncCheckpointModel: Model<ISyncCheckpoint> =
  (mongoose.models.SyncCheckpoint as Model<ISyncCheckpoint>) ||
  mongoose.model<ISyncCheckpoint>("SyncCheckpoint", syncCheckpointSchema);
