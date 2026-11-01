import mongoose, { Schema, type Document, type Model } from "mongoose";

export type IntegrationJobType =
  | "woocommerce_validate_connection"
  | "woocommerce_register_webhooks"
  | "woocommerce_catalog_full_sync"
  | "woocommerce_webhook_event"
  | "woocommerce_product_reconciliation"
  | "woocommerce_order_backfill"
  | "shopify_validate_connection"
  | "shopify_register_webhooks"
  | "shopify_catalog_full_sync"
  | "shopify_webhook_event"
  | "shopify_product_reconciliation"
  | "order_fulfillment";

export interface IIntegrationJob extends Document {
  _id: mongoose.Types.ObjectId;
  connected_store_id: mongoose.Types.ObjectId;
  integration_event_id?: mongoose.Types.ObjectId;
  job_type: IntegrationJobType;
  idempotency_key: string;
  payload?: unknown;
  status: "pending" | "queued" | "processing" | "succeeded" | "failed" | "dead_letter";
  queue_job_id?: string;
  published_at?: Date;
  priority: number;
  attempt_count: number;
  max_attempts: number;
  available_at: Date;
  started_at?: Date;
  completed_at?: Date;
  error_code?: string;
  error_message?: string;
}

const integrationJobSchema = new Schema<IIntegrationJob>(
  {
    connected_store_id: {
      type: Schema.Types.ObjectId,
      ref: "ConnectedStore",
      required: true,
      index: true,
    },
    integration_event_id: { type: Schema.Types.ObjectId, ref: "IntegrationEvent" },
    job_type: { type: String, required: true, index: true },
    idempotency_key: { type: String, required: true, unique: true },
    payload: { type: Schema.Types.Mixed },
    status: {
      type: String,
      enum: [
        "pending",
        "queued",
        "processing",
        "succeeded",
        "failed",
        "dead_letter",
      ],
      default: "pending",
      index: true,
    },
    queue_job_id: { type: String, index: true },
    published_at: Date,
    priority: { type: Number, default: 0 },
    attempt_count: { type: Number, default: 0, min: 0 },
    max_attempts: { type: Number, default: 8, min: 1 },
    available_at: { type: Date, default: Date.now, index: true },
    started_at: Date,
    completed_at: Date,
    error_code: { type: String, maxlength: 100 },
    error_message: { type: String, maxlength: 2000 },
  },
  { timestamps: true },
);

integrationJobSchema.index({ status: 1, available_at: 1, priority: -1 });

export const IntegrationJobModel: Model<IIntegrationJob> =
  (mongoose.models.IntegrationJob as Model<IIntegrationJob>) ||
  mongoose.model<IIntegrationJob>("IntegrationJob", integrationJobSchema);
